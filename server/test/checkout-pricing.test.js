import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import config from '../config/db.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-checkout-test-key';
const schema = `crocs_checkout_test_${process.pid}_${Date.now()}`;
config.DB = schema;

const { default: db } = await import('../models/index.js');
const { default: app } = await import('../index.js');
db.sequelize.options.logging = false;

test('checkout uses database prices and costs and rolls back failed purchases', async () => {
  const connection = await mysql.createConnection({
    host: config.HOST, user: config.USER, password: config.PASSWORD, multipleStatements: true,
  });
  await connection.query(`CREATE DATABASE \`${schema}\``);
  let server;
  try {
    await connection.query(`USE \`${schema}\``);
    const jibbitzModels = [db.JibbitzCategory, db.Jibbitz, db.JibbitzStock, db.JibbitzImage, db.JibbitzGroup,
      db.JibbitzGroupItem, db.JibbitzPromotion, db.JibbitzPromotionItem, db.JibbitzPromotionSale, db.JibbitzOrderItem];
    for (const model of [db.User, db.Category, db.Gender, db.Size_Types, db.Size, db.Color, db.Product, db.ProductColor,
      db.ProductColorSize, db.Promotion, db.ProductPromotion, db.Order, db.OrderItem, db.PromotionSale, ...jibbitzModels]) await model.sync();

    // Repõe o motor antigo para confirmar que a migração o corrige e limpa as associações órfãs.
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const model of [...jibbitzModels].reverse()) {
      const table = model.getTableName();
      const [keys] = await connection.query(`SELECT CONSTRAINT_NAME AS name FROM information_schema.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'`, [table]);
      for (const { name } of keys) await connection.query(`ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${name}\``);
      await connection.query(`ALTER TABLE \`${table}\` ENGINE = MyISAM`);
    }
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');

    const category = await db.JibbitzCategory.create({ name: 'Letras' });
    const charm = await db.Jibbitz.create({ name: 'Letra A', category_id: category.category_id, price: 250 });
    const charmId = charm.jibbitz_id;
    const charmStock = await db.JibbitzStock.create({ jibbitz_id: charmId, stock_quantity: 10, cost_price: 20 });
    const group = await db.JibbitzGroup.create({ name: 'Alfabeto' });
    await db.JibbitzGroupItem.bulkCreate([
      { group_id: group.group_id, jibbitz_id: charmId, variant_label: 'A' },
      { group_id: group.group_id, jibbitz_id: 999, variant_label: '' },
    ]);
    const migration = await readFile(new URL('../migrations/20270102_jibbitz_innodb.sql', import.meta.url), 'utf8');
    await connection.query(migration);
    await connection.query(migration);
    const [engines] = await connection.query(`SELECT DISTINCT ENGINE AS engine FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME LIKE 'jibbitz%'`);
    assert.deepEqual(engines.map(row => row.engine), ['InnoDB']);
    assert.deepEqual((await db.JibbitzGroupItem.findAll()).map(item => item.jibbitz_id), [charmId]);

    const user = await db.User.create({ username: 'cliente', email: 'c@example.invalid', password: 'x', tipo_usuario: 'comum' });
    const productCategory = await db.Category.create({ name: 'Sapatos' });
    const gender = await db.Gender.create({ name: 'Unissex' });
    const color = await db.Color.create({ name: 'Preto', hex_code: '#000000' });
    const type = await db.Size_Types.create({ name: 'EU' });
    const size = await db.Size.create({ size: '38', size_type_id: type.size_type_id });
    const product = await db.Product.create({ name: 'Clog', price: 1000, category_id: productCategory.category_id, gender_id: gender.gender_id, status: 'ativo' });
    const productColor = await db.ProductColor.create({ product_id: product.product_id, color_id: color.color_id });
    const variant = await db.ProductColorSize.create({
      product_color_id: productColor.product_color_id, size_id: size.size_id, gender_id: gender.gender_id,
      stock_quantity: 5, price_override: 0, cost_price: 300,
    });

    server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
    const token = jwt.sign({ user_id: user.user_id, iat: Math.floor(Date.now() / 1000) + 5 }, process.env.JWT_SECRET);
    const post = async (path, cart, headers = { Authorization: `Bearer ${token}` }) => {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api/orders${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ cart, paymentMethod: 'mpesa', customer: { deliveryInfo: { first_name: 'Ana', last_name: 'T', phone: '840000000' } } }),
      });
      return { status: response.status, data: response.status === 401 ? null : await response.json() };
    };
    const jibbitz = (price, quantity = 1, extra = {}) => ({ type: 'jibbitz', jibbitz_id: charmId, quantity, price, ...extra });
    const shoe = (price, quantity = 1, extra = {}) => ({ type: 'product', product_color_size_id: variant.product_color_size_id, quantity, price, ...extra });
    const stocks = async () => [(await charmStock.reload()).stock_quantity, (await variant.reload()).stock_quantity];

    // Valores adulterados são recusados e devolvem o preço correto, sem custos
    assert.equal((await post('/quote', [jibbitz(1)], {})).status, 401);
    for (const cart of [
      [jibbitz(1)], [shoe(1)], [shoe(1000), jibbitz(0.01)], [jibbitz(undefined)],
      [shoe(500, 1, { is_on_promotion: true, promotion_id: 1, promo_price: 500, base_price: 500 })],
    ]) {
      const result = await post('/', cart);
      assert.equal(result.status, 409);
      assert.equal(result.data.code, 'PRICE_CHANGED');
      assert.equal(JSON.stringify(result.data).includes('cost'), false);
    }
    for (const quantity of [0, -1, 1.5, 'x']) assert.equal((await post('/', [jibbitz(250, quantity)])).status, 400);
    assert.equal((await post('/', [{ type: 'outro', quantity: 1, price: 1 }])).status, 400);
    assert.equal((await post('/', [{ ...jibbitz(250), jibbitz_id: 999 }])).status, 404);
    assert.equal((await post('/', undefined)).status, 400);
    assert.equal(await db.Order.count(), 0);
    assert.deepEqual(await stocks(), [10, 5]);

    // O custo e a referência do produto enviados pelo browser são ignorados
    const bought = await post('/', [jibbitz(250, 2, { unit_cost: 0 }), shoe(1000, 1, { product_id: 999, cost_price: 0 })]);
    assert.equal(bought.status, 201);
    assert.equal(bought.data.order.total_amount, 1500);
    const line = await db.JibbitzOrderItem.findOne();
    assert.deepEqual([Number(line.unit_cost), Number(line.profit_without_promo)], [20, 460]);
    const shoeLine = await db.OrderItem.findOne();
    assert.deepEqual([shoeLine.product_id, Number(shoeLine.custo_unidade), Number(shoeLine.lucro_sem_promocao)], [product.product_id, 300, 700]);
    assert.deepEqual(await stocks(), [8, 4]);

    // Falha no segundo artigo: o stock do jibbitz é reposto
    assert.equal((await post('/', [jibbitz(250, 3), shoe(1000, 99)])).status, 409);
    assert.deepEqual(await stocks(), [8, 4]);
    assert.equal(await db.Order.count(), 1);
    assert.equal(await db.JibbitzOrderItem.count(), 1);

    // Promoções: preço calculado no servidor, limite partilhado e fim automático
    const dates = { start_date: new Date(Date.now() - 3600000), end_date: new Date(Date.now() + 3600000) };
    const charmPromo = await db.JibbitzPromotion.create({ name: 'J30', discount_percentage: 30, promo_stock_limit: 3, ...dates });
    await db.JibbitzPromotionItem.create({ promotion_id: charmPromo.promotion_id, group_id: group.group_id });
    const shoePromo = await db.Promotion.create({ name: 'P50', discount_percentage: 50, ...dates });
    await db.ProductPromotion.create({ promotion_id: shoePromo.promotion_id, product_id: product.product_id });
    const quote = await post('/quote', [jibbitz(250), shoe(1000)]);
    assert.deepEqual(quote.data.items.map(item => [item.base_price, item.price, item.promotion_name]), [[250, 175, 'J30'], [1000, 500, 'P50']]);
    assert.equal((await post('/', [jibbitz(175, 4)])).status, 409);
    assert.equal((await post('/', [jibbitz(175, 2), jibbitz(175, 2)])).status, 409);
    assert.equal((await post('/', [jibbitz(175, 3), shoe(500, 99)])).status, 409);
    assert.equal((await charmPromo.reload()).promo_stock_used, 0);
    const promoted = await post('/', [jibbitz(175, 3), shoe(500, 2)]);
    assert.equal(promoted.status, 201);
    assert.deepEqual([promoted.data.order.subtotal, promoted.data.order.discount_amount, promoted.data.order.total_amount], [2750, 1225, 1525]);
    assert.equal((await charmPromo.reload()).promo_stock_used, 3);
    assert.ok(charmPromo.end_date <= new Date());
    assert.ok((await shoePromo.reload()).end_date > new Date());
    assert.equal((await post('/quote', [jibbitz(175)])).data.items[0].price, 250);
    assert.equal(await db.JibbitzPromotionSale.count(), 1);
    assert.equal(await db.PromotionSale.count(), 1);

    // Compras em simultâneo não vendem mais do que o stock
    const results = await Promise.all([1, 2, 3].map(() => post('/', [jibbitz(250, 2)])));
    assert.equal(results.filter(result => result.status === 201).length, 2);
    assert.deepEqual(await stocks(), [1, 2]);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await db.sequelize.close();
    await connection.query(`DROP DATABASE IF EXISTS \`${schema}\``);
    await connection.end();
  }
});
