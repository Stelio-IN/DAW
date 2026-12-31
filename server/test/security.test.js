import test from 'node:test';
import assert from 'node:assert/strict';
import { Writable } from 'node:stream';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-security-test-key';

const { default: db } = await import('../models/index.js');
const { default: cloudinary } = await import('../config/cloudinary.js');
const { default: app } = await import('../index.js');

test('real routes enforce permissions, session ownership and upload limits', async () => {
  const original = {
    findUser: db.User.findByPk,
    findColor: db.ProductColor.findByPk,
    createImage: db.ProductImage.create,
    uploadStream: cloudinary.uploader.upload_stream,
    transaction: db.sequelize.transaction,
    createOrder: db.Order.create,
    updateOrder: db.Order.update,
    findOrder: db.Order.findByPk,
    updateProduct: db.Product.update,
    findProduct: db.Product.findByPk,
    updateStock: db.ProductColorSize.update,
    findStock: db.ProductColorSize.findByPk,
    updatePromotion: db.Promotion.update,
    findPromotion: db.Promotion.findByPk,
  };
  let uploaded = 0;
  let createdOrder;
  let adminRole = 'admin';
  db.User.findByPk = async id => id === 1 ? { user_id: 1, tipo_usuario: adminRole }
    : id === 2 ? { user_id: 2, tipo_usuario: 'comum' } : null;
  db.ProductColor.findByPk = async id => id === 7 ? { product_color_id: 7 } : null;
  db.ProductImage.create = async data => data;
  cloudinary.uploader.upload_stream = (options, callback) => new Writable({
    write(chunk, encoding, done) { uploaded += chunk.length; done(); },
    final(done) { callback(null, { secure_url: 'https://example.invalid/image.png' }); done(); },
  });
  db.sequelize.transaction = async () => ({ commit: async () => {}, rollback: async () => {} });
  db.Order.create = async values => {
    createdOrder = values;
    return { order_id: 99, status: 'PAID', save: async () => {} };
  };
  for (const model of [db.Order, db.Product, db.ProductColorSize, db.Promotion]) {
    model.update = async () => [1];
    model.findByPk = async () => ({ id: 1 });
  }

  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const token = id => jwt.sign({ user_id: id, tipo_usuario: 'admin' }, process.env.JWT_SECRET);
  const admin = { Authorization: `Bearer ${token(1)}` };
  const customer = { Authorization: `Bearer ${token(2)}` };
  const deletedUser = { Authorization: `Bearer ${token(3)}` };
  const json = { 'Content-Type': 'application/json' };
  const send = (path, method, headers = {}, body = '{}') => fetch(base + path, {
    method, headers: { ...json, ...headers }, body,
  });
  const image = (data, type, field = 'image') => {
    const form = new FormData();
    form.append(field, new Blob([data], { type }), 'test-image');
    return form;
  };
  const upload = (body, headers = admin, path = '/api/images/upload/7') =>
    fetch(base + path, { method: 'POST', headers, body });

  try {
    const writes = [
      ['/api/products', 'POST'], ['/api/products/1', 'PUT'], ['/api/products/1', 'DELETE'],
      ['/api/categories', 'POST'], ['/api/colors/1', 'PUT'], ['/api/gender/1', 'DELETE'],
      ['/api/sizes', 'POST'], ['/api/sizesType/1', 'PUT'],
      ['/api/product-colors', 'POST'], ['/api/product-colors/1', 'PUT'], ['/api/product-colors/1', 'DELETE'],
      ['/api/product-color-size', 'POST'], ['/api/product-color-size/1', 'PUT'], ['/api/product-color-size/1', 'DELETE'],
      ['/api/product-images', 'POST'], ['/api/product-images/1', 'PUT'], ['/api/product-images/1', 'DELETE'],
      ['/api/product-promotions', 'POST'], ['/api/product-promotions/1', 'PUT'], ['/api/product-promotions/1', 'DELETE'],
      ['/api/product-product-promotions', 'POST'], ['/api/product-product-promotions/1', 'DELETE'],
      ['/api/orders/1', 'PUT'], ['/api/orders/1', 'DELETE'],
      ['/api/orderitems', 'POST'], ['/api/orderitems/1', 'PUT'], ['/api/orderitems/1', 'DELETE'],
      ['/api/admin/orders/1/fulfillment', 'PUT'],
      ['/create-order', 'POST'], ['/capture-order', 'POST'],
    ];
    for (const resource of ['products', 'categories', 'colors', 'gender', 'sizes', 'sizesType', 'product-colors', 'product-color-size', 'product-images', 'product-promotions', 'product-product-promotions']) {
      writes.push([`/api/${resource}`, 'POST'], [`/api/${resource}/1`, 'PUT'], [`/api/${resource}/1`, 'DELETE']);
    }
    for (const [path, method] of writes) {
      assert.equal((await send(path, method)).status, 401, `${method} ${path}: missing token`);
      assert.equal((await send(path, method, customer)).status, 403, `${method} ${path}: customer`);
    }
    adminRole = 'comum';
    assert.equal((await send('/api/products', 'POST', admin)).status, 403);
    adminRole = 'admin';
    for (const path of ['/api/orders/1', '/api/products/1', '/api/product-color-size/1', '/api/product-promotions/1']) {
      assert.equal((await send(path, 'PUT', admin)).status, 200, `administrator update ${path}`);
    }
    assert.equal((await send('/api/orders/1', 'PUT', admin, JSON.stringify({ user_id: 99 }))).status, 400);
    assert.equal((await send('/api/orders/1', 'PUT', admin, JSON.stringify({ order_id: 99 }))).status, 400);
    assert.equal((await send('/api/orders', 'POST')).status, 401);
    assert.equal((await send('/api/orders', 'POST', deletedUser)).status, 403);
    assert.equal((await send('/api/orders', 'POST', { Authorization: `Bearer ${jwt.sign({ tipo_usuario: 'admin' }, process.env.JWT_SECRET)}` })).status, 403);
    assert.equal((await send('/api/orders', 'POST', { Authorization: `Basic ${token(2)}` })).status, 401);
    assert.equal((await send('/api/payments', 'POST')).status, 401);
    assert.equal((await send('/api/payments', 'POST', deletedUser)).status, 403);
    assert.equal((await send('/api/payments', 'POST', customer)).status, 400);

    const order = JSON.stringify({
      user_id: 99,
      customer: { id: 99, user_id: 99, deliveryInfo: { first_name: 'Test', last_name: 'User' } },
      cart: [], paymentMethod: 'mpesa',
    });
    assert.equal((await send('/api/orders', 'POST', customer, order)).status, 201);
    assert.equal(createdOrder.user_id, 2);

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.equal((await upload(image(png, 'image/png'), {})).status, 401);
    assert.equal((await upload(image(png, 'image/png'), customer)).status, 403);
    assert.equal((await upload(new FormData())).status, 400);
    assert.equal((await upload(image('not an image', 'text/plain'))).status, 415);
    assert.equal((await upload(image('not an image', 'image/png'))).status, 400);
    assert.equal((await upload(image(png, 'image/png', 'wrong'))).status, 400);
    assert.equal((await upload(image(png, 'image/png'), admin, '/api/images/upload/invalid')).status, 400);
    assert.equal((await upload(image(png, 'image/png'), admin, '/api/images/upload/999')).status, 404);
    assert.equal((await upload(image(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png'))).status, 413);
    assert.equal(uploaded, 0);
    const response = await upload(image(png, 'image/png'));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).image.product_color_id, 7);
    assert.equal(uploaded, png.length);
    for (const [bytes, type] of [
      [Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg'],
      [Buffer.from('GIF89a'), 'image/gif'],
      [Buffer.from('RIFF0000WEBP'), 'image/webp'],
    ]) {
      assert.equal((await upload(image(bytes, type))).status, 200);
    }
    uploaded = 0;
    const maxSizePng = Buffer.alloc(5 * 1024 * 1024);
    png.copy(maxSizePng);
    assert.equal((await upload(image(maxSizePng, 'image/png'))).status, 200);
    assert.equal(uploaded, maxSizePng.length);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    db.User.findByPk = original.findUser;
    db.ProductColor.findByPk = original.findColor;
    db.ProductImage.create = original.createImage;
    cloudinary.uploader.upload_stream = original.uploadStream;
    db.sequelize.transaction = original.transaction;
    db.Order.create = original.createOrder;
    db.Order.update = original.updateOrder;
    db.Order.findByPk = original.findOrder;
    db.Product.update = original.updateProduct;
    db.Product.findByPk = original.findProduct;
    db.ProductColorSize.update = original.updateStock;
    db.ProductColorSize.findByPk = original.findStock;
    db.Promotion.update = original.updatePromotion;
    db.Promotion.findByPk = original.findPromotion;
    await db.sequelize.close();
  }
});
