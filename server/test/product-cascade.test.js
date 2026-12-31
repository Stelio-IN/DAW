import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import config from '../config/db.js';

test('product cascade migration removes catalog and sold items but preserves orders', async () => {
  const sql = await readFile(new URL('../migrations/20261231_product_delete_cascade.sql', import.meta.url), 'utf8');
  const schema = `crocs_cascade_test_${process.pid}_${Date.now()}`;
  const connection = await mysql.createConnection({
    host: config.HOST, user: config.USER, password: config.PASSWORD, multipleStatements: true,
  });
  let created = false;
  const runMigration = async () => {
    const procedure = sql.slice(sql.indexOf('CREATE PROCEDURE'), sql.indexOf('END$$') + 3);
    await connection.query('DROP PROCEDURE IF EXISTS migrate_product_delete_cascade');
    await connection.query(procedure);
    await connection.query('CALL migrate_product_delete_cascade()');
    await connection.query('DROP PROCEDURE migrate_product_delete_cascade');
  };
  try {
    await connection.query(`CREATE DATABASE \`${schema}\``);
    created = true;
    await connection.query(`USE \`${schema}\``);
    const edges = [...sql.matchAll(/\(\d+, '(\w+)', '(\w+)', '(\w+)', '(\w+)', '(CASCADE|RESTRICT)', '(\w+)'\)/g)]
      .map(([, child, column, parent, parentColumn, rule]) => ({ child, column, parent, parentColumn, rule }));
    assert.equal(edges.length, 17);
    const primaryKeys = {
      products: 'product_id', productcolors: 'product_color_id',
      product_color_sizes: 'product_color_size_id', productimages: 'image_id',
      productsizes: 'product_size_id', product_promotions: 'id', reviews: 'review_id',
      wishlists: 'wishlist_id', price_history: 'price_history_id', orderitems: 'order_item_id',
      compras: 'order_item_id', promotion_sales: 'promotion_sale_id',
    };
    for (const [table, primaryKey] of Object.entries(primaryKeys)) {
      const columns = new Set([primaryKey, ...edges.filter(edge => edge.child === table).map(edge => edge.column)]);
      await connection.query(`CREATE TABLE \`${table}\` (${[...columns].map(column =>
        `\`${column}\` INT ${column === primaryKey ? 'PRIMARY KEY' : 'NULL'}`).join(',')}) ENGINE=MyISAM`);
    }
    for (const table of ['products', 'productcolors', 'productimages']) {
      await connection.query(`ALTER TABLE \`${table}\` ENGINE=InnoDB`);
    }
    await connection.query(`
      ALTER TABLE productcolors ADD CONSTRAINT fk_product FOREIGN KEY (product_id) REFERENCES products(product_id);
      ALTER TABLE productcolors ADD CONSTRAINT duplicate_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE;
      ALTER TABLE productimages ADD CONSTRAINT fk_pi_product_color FOREIGN KEY (product_color_id) REFERENCES productcolors(product_color_id);
      ALTER TABLE productimages ADD CONSTRAINT duplicate_image FOREIGN KEY (product_color_id) REFERENCES productcolors(product_color_id) ON DELETE CASCADE;
      INSERT INTO productsizes VALUES (1, 999);
    `);
    await assert.rejects(runMigration(), /Orphan references/);
    const [engine] = await connection.query("SHOW TABLE STATUS WHERE Name='productsizes'");
    assert.equal(engine[0].Engine, 'MyISAM');
    await connection.query('DELETE FROM productsizes WHERE product_size_id=1');
    await runMigration();
    await connection.query(`
      ALTER TABLE orderitems DROP FOREIGN KEY fk_history_order_size;
      ALTER TABLE orderitems ADD CONSTRAINT fk_history_order_size FOREIGN KEY (product_color_size_id)
        REFERENCES product_color_sizes(product_color_size_id) ON DELETE RESTRICT ON UPDATE CASCADE;
    `);
    await runMigration();
    const [rules] = await connection.query(`
      SELECT TABLE_NAME, CONSTRAINT_NAME, DELETE_RULE
      FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE()
    `);
    assert.equal(rules.length, edges.length);
    assert.ok(rules.every(rule => rule.DELETE_RULE === 'CASCADE'));
    for (const table of ['orders', 'paymentos', 'colors', 'sizes', 'promotions']) {
      await connection.query(`CREATE TABLE \`${table}\` (id INT PRIMARY KEY, total_amount INT) ENGINE=InnoDB`);
      await connection.query(`INSERT INTO \`${table}\` VALUES (1, 100)`);
    }

    const seed = async id => {
      await connection.query(`
        INSERT INTO products VALUES (${id});
        INSERT INTO productcolors VALUES (${id},${id});
        INSERT INTO product_color_sizes VALUES (${id},${id});
        INSERT INTO productimages VALUES (${id},${id},${id});
        INSERT INTO productsizes VALUES (${id},${id});
        INSERT INTO product_promotions VALUES (${id},${id},NULL,NULL),(${id + 100},NULL,${id},NULL),(${id + 200},NULL,NULL,${id});
        INSERT INTO reviews VALUES (${id},${id});
        INSERT INTO wishlists VALUES (${id},${id});
        INSERT INTO price_history VALUES (${id},${id});
      `);
    };
    await seed(1);
    await seed(2);
    await connection.query(`
      INSERT INTO orderitems VALUES (1,1,1),(2,2,2);
      INSERT INTO compras VALUES (1,1),(2,2);
      INSERT INTO promotion_sales VALUES (1,1,1,1),(2,2,2,2);
    `);
    await connection.query('DELETE FROM products WHERE product_id=1');
    for (const table of Object.keys(primaryKeys)) {
      const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
      assert.equal(rows[0].count, table === 'product_promotions' ? 3 : 1, table);
    }
    for (const [index, edge] of edges.filter(edge => ['orderitems', 'compras', 'promotion_sales'].includes(edge.child)).entries()) {
      const id = 10 + index;
      await seed(id);
      await connection.query(`INSERT INTO \`${edge.child}\` (\`${primaryKeys[edge.child]}\`,\`${edge.column}\`) VALUES (?,?)`, [id, id]);
      await connection.query('DELETE FROM products WHERE product_id=?', [id]);
      const [catalog] = await connection.query('SELECT * FROM product_color_sizes WHERE product_color_size_id=?', [id]);
      const [history] = await connection.query(`SELECT * FROM \`${edge.child}\` WHERE \`${primaryKeys[edge.child]}\`=?`, [id]);
      assert.equal(catalog.length, 0);
      assert.equal(history.length, 0);
    }
    for (const table of ['orders', 'paymentos', 'colors', 'sizes', 'promotions']) {
      const [rows] = await connection.query(`SELECT * FROM \`${table}\``);
      assert.deepEqual(rows, [{ id: 1, total_amount: 100 }]);
    }
  } finally {
    if (created) await connection.query(`DROP DATABASE \`${schema}\``);
    await connection.end();
  }
});
