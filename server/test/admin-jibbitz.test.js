import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Writable } from 'node:stream';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import config from '../config/db.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-jibbitz-test-key';
// Base de dados temporária: o nome é trocado antes de os modelos serem carregados.
const schema = `crocs_jibbitz_test_${process.pid}_${Date.now()}`;
config.DB = schema;

const { default: db } = await import('../models/index.js');
const { default: cloudinary } = await import('../config/cloudinary.js');
const { default: app } = await import('../index.js');
db.sequelize.options.logging = false;

test('administrators manage jibbitz, stock, images, groups, promotions and sales', async () => {
  const connection = await mysql.createConnection({
    host: config.HOST, user: config.USER, password: config.PASSWORD, multipleStatements: true,
  });
  await connection.query(`CREATE DATABASE \`${schema}\``);
  const originalUpload = cloudinary.uploader.upload_stream;
  let server;
  try {
    await connection.query(`USE \`${schema}\``);
    await connection.query(await readFile(new URL('../migrations/20261223_order_fulfillment.sql', import.meta.url), 'utf8'));
    for (const model of [db.User, db.Order, db.JibbitzCategory, db.Jibbitz, db.JibbitzStock, db.JibbitzImage,
      db.JibbitzGroup, db.JibbitzGroupItem, db.JibbitzPromotion, db.JibbitzPromotionItem,
      db.JibbitzPromotionSale, db.JibbitzOrderItem]) await model.sync();
    const admin = await db.User.create({ username: 'gestor', email: 'gestor@example.invalid', password: 'x', tipo_usuario: 'admin' });
    const customer = await db.User.create({ username: 'cliente', email: 'cliente@example.invalid', password: 'x', tipo_usuario: 'comum' });
    cloudinary.uploader.upload_stream = (options, callback) => new Writable({
      write(chunk, encoding, done) { done(); },
      final(done) { callback(null, { secure_url: `https://example.invalid/${options.folder}.avif` }); done(); },
    });

    server = await new Promise(resolve => {
      const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const bearer = user => ({ Authorization: `Bearer ${jwt.sign({ user_id: user.user_id, iat: Math.floor(Date.now() / 1000) + 5 }, process.env.JWT_SECRET)}` });
    const call = async (method, path, body, headers = bearer(admin)) => {
      const response = await fetch(`${origin}/api/admin/jibbitz${path}`, {
        method, headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, data: /^[{[]/.test(text) ? JSON.parse(text) : text };
    };
    const expectStatus = async (status, ...args) => {
      const result = await call(...args);
      assert.equal(result.status, status, `${args[0]} ${args[1]}: ${JSON.stringify(result.data)}`);
      return result.data;
    };

    // Acesso
    await expectStatus(401, 'GET', '', undefined, {});
    await expectStatus(403, 'GET', '', undefined, bearer(customer));
    await expectStatus(403, 'DELETE', '/1', undefined, bearer(customer));

    // Categorias
    const category = await expectStatus(201, 'POST', '/categorias', { name: 'Letras' });
    await expectStatus(409, 'POST', '/categorias', { name: 'Letras' });
    await expectStatus(400, 'POST', '/categorias', { name: ' ' });
    const spare = await expectStatus(201, 'POST', '/categorias', { name: 'Vazia' });
    await expectStatus(204, 'DELETE', `/categorias/${spare.category_id}`);

    // Cadastro
    const base = { name: 'Letra A', category_id: category.category_id, price: 250, status: 'ativo' };
    for (const invalid of [{ name: '' }, { price: 0 }, { price: 'abc' }, { category_id: 999 }, { status: 'x' }, { stock_quantity: -1 }, { image_url: 'javascript:alert(1)' }]) {
      const result = await call('POST', '', { ...base, ...invalid });
      assert.ok([400, 404].includes(result.status), JSON.stringify(invalid));
    }
    const first = await expectStatus(201, 'POST', '', { ...base, stock_quantity: 10, cost_price: 20, sku: 'A-1', image_url: 'https://example.invalid/a.avif' });
    await expectStatus(409, 'POST', '', { ...base, sku: 'A-1' });
    assert.equal(await db.Jibbitz.count(), 1);
    const second = await expectStatus(201, 'POST', '', { ...base, name: 'Letra B' });
    const id = first.jibbitz_id;
    await expectStatus(200, 'PUT', `/${id}`, { ...base, name: 'Letra A dourada', price: 300 });
    await expectStatus(404, 'GET', '/999');
    await expectStatus(409, 'DELETE', `/categorias/${category.category_id}`);

    // Stock
    assert.equal((await expectStatus(200, 'PUT', `/${id}/stock`, { adjust: 5, cost_price: 25 })).stock_quantity, 15);
    assert.equal((await expectStatus(200, 'PUT', `/${id}/stock`, { adjust: -5 })).stock_quantity, 10);
    await expectStatus(409, 'PUT', `/${id}/stock`, { adjust: -11 });
    await expectStatus(400, 'PUT', `/${id}/stock`, { adjust: 1.5 });
    await expectStatus(400, 'PUT', `/${id}/stock`, {});
    await expectStatus(409, 'PUT', `/${second.jibbitz_id}/stock`, { sku: 'A-1' });
    await expectStatus(200, 'PUT', `/${id}/stock`, { sku: 'A-1' });

    // Imagens: existe sempre exatamente uma principal
    const extra = await expectStatus(201, 'POST', `/${id}/imagens`, { image_url: 'https://example.invalid/b.avif' });
    assert.equal(Boolean(extra.is_primary), false);
    assert.equal(Boolean((await expectStatus(200, 'PUT', `/imagens/${extra.image_id}/principal`)).is_primary), true);
    assert.equal(await db.JibbitzImage.count({ where: { jibbitz_id: id, is_primary: true } }), 1);
    await expectStatus(204, 'DELETE', `/imagens/${extra.image_id}`);
    assert.equal(await db.JibbitzImage.count({ where: { jibbitz_id: id, is_primary: true } }), 1);
    const upload = async (bytes, type) => {
      const form = new FormData();
      form.append('is_primary', 'true');
      form.append('image', new Blob([bytes], { type }), 'imagem');
      const response = await fetch(`${origin}/api/admin/jibbitz/${id}/imagens/upload`, { method: 'POST', headers: bearer(admin), body: form });
      return { status: response.status, data: await response.json() };
    };
    assert.equal((await upload('texto', 'text/plain')).status, 415);
    assert.equal((await upload('texto', 'image/avif')).status, 400);
    const uploaded = await upload(Buffer.from('\0\0\0\x20ftypavif'), 'image/avif');
    assert.equal(uploaded.status, 201);
    assert.equal(Boolean(uploaded.data.is_primary), true);
    assert.equal(uploaded.data.image_url, `https://example.invalid/jibbitz/${id}.avif`);

    // Grupos
    const group = await expectStatus(201, 'POST', '/grupos', { name: 'Alfabeto', group_type: 'letters' });
    await expectStatus(201, 'POST', `/grupos/${group.group_id}/itens`, { jibbitz_id: id, variant_label: 'A' });
    await expectStatus(409, 'POST', `/grupos/${group.group_id}/itens`, { jibbitz_id: id });

    // Promoções: o estado inativo também deixa de contar na loja
    const campaign = {
      name: 'Campanha', discount_percentage: 50, status: 'ativo', promo_stock_limit: '',
      start_date: new Date(Date.now() - 3600000).toISOString(), end_date: new Date(Date.now() + 3600000).toISOString(),
    };
    await expectStatus(400, 'POST', '/promocoes', { ...campaign, end_date: campaign.start_date });
    await expectStatus(400, 'POST', '/promocoes', { ...campaign, discount_percentage: 100 });
    const promotion = await expectStatus(201, 'POST', '/promocoes', campaign);
    await expectStatus(400, 'POST', `/promocoes/${promotion.promotion_id}/itens`, { jibbitz_id: id, group_id: group.group_id });
    await expectStatus(201, 'POST', `/promocoes/${promotion.promotion_id}/itens`, { group_id: group.group_id });
    const storeItem = async () => (await (await fetch(`${origin}/api/jibbitz/jibs`)).json()).find(item => item.jibbitz_id === id);
    assert.equal(Number((await storeItem()).promo_price), 150);
    await expectStatus(200, 'PUT', `/promocoes/${promotion.promotion_id}`, { ...campaign, status: 'inativo' });
    assert.equal((await storeItem()).promo_price, null);

    // Venda real pelo fluxo da loja e rastreio
    const order = await fetch(`${origin}/api/orders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...bearer(customer) },
      body: JSON.stringify({
        customer: { deliveryInfo: { first_name: 'Ana', last_name: 'Teste', phone: '840000000' } },
        cart: [{ type: 'jibbitz', jibbitz_id: id, quantity: 2, price: 300, unit_cost: 25 }], paymentMethod: 'mpesa',
      }),
    });
    assert.equal(order.status, 201);
    const [sale] = await expectStatus(200, 'GET', '/vendas');
    assert.deepEqual([sale.jibbitz_id, sale.quantity, Number(sale.total), Number(sale.profit), sale.fulfillment_status],
      [id, 2, 600, 550, 'NOT_RECORDED']);
    const info = await expectStatus(200, 'GET', `/${id}`);
    assert.deepEqual([info.stock_quantity, info.units_sold, info.sales.length, info.groups.length, info.promotions.length], [8, 2, 1, 1, 1]);

    // Eliminação: o histórico de vendas fica protegido
    await expectStatus(409, 'DELETE', `/${id}`);
    await expectStatus(204, 'DELETE', `/${second.jibbitz_id}`);
    assert.equal(await db.JibbitzStock.count(), 1);
    await expectStatus(204, 'DELETE', `/grupos/${group.group_id}`);
    assert.equal(await db.JibbitzPromotionItem.count(), 0);
    await expectStatus(204, 'DELETE', `/promocoes/${promotion.promotion_id}`);
    assert.equal((await expectStatus(200, 'GET', '')).length, 1);
  } finally {
    cloudinary.uploader.upload_stream = originalUpload;
    if (server) await new Promise(resolve => server.close(resolve));
    await db.sequelize.close();
    await connection.query(`DROP DATABASE IF EXISTS \`${schema}\``);
    await connection.end();
  }
});
