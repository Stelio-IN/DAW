import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
process.env.NODE_ENV = 'test';
const { default: db } = await import('../models/index.js');
const { default: adminRoutes } = await import('../routes/adminRoutes.js');
const { adminForWrites } = await import('../middleware/authMiddleware.js');

test('admin access and fulfillment transitions use authenticated roles and preserve payment', async () => {
  const originalSecret = process.env.JWT_SECRET;
  const original = {
    findUser: db.User.findByPk,
    findOrder: db.Order.findByPk,
    query: db.sequelize.query,
    transaction: db.sequelize.transaction,
  };
  process.env.JWT_SECRET = 'isolated-test-key-not-used-by-the-application';
  const order = { order_id: 17, payment_status: 'PAID', stock: 5 };
  let fulfillment = null;
  let role = 'admin';
  const history = [];
  db.User.findByPk = async (id) => id === 1 ? { user_id: 1, tipo_usuario: role } : { user_id: id, tipo_usuario: 'comum' };
  db.Order.findByPk = async (id) => Number(id) === 17 ? order : null;
  db.sequelize.transaction = async callback => callback({ LOCK: { UPDATE: 'UPDATE' } });
  db.sequelize.query = async (sql, options) => {
    const values = options.replacements;
    if (sql.startsWith('SELECT fulfillment_status')) return fulfillment ? [{ fulfillment_status: fulfillment }] : [];
    if (sql.startsWith('SELECT h.previous_status')) return [...history].reverse();
    if (sql.startsWith('INSERT INTO order_fulfillment ')) { fulfillment = values.nextStatus; return []; }
    if (sql.startsWith('INSERT INTO order_fulfillment_history ')) {
      history.push({ previous_status: values.previous, new_status: values.nextStatus, changed_by: 'admin' });
      return [];
    }
    throw new Error('Unexpected query');
  };
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminRoutes);
  app.use('/protected', adminForWrites, (req, res) => res.json({ ok: true }));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const token = (id, tipo_usuario) => jwt.sign({ user_id: id, tipo_usuario }, process.env.JWT_SECRET);
  const admin = { Authorization: `Bearer ${token(1, 'admin')}` };
  const customer = { Authorization: `Bearer ${token(2, 'admin')}` };
  const write = (headers, status) => fetch(`${base}/api/admin/orders/17/fulfillment`, {
    method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
  });
  try {
    assert.equal((await fetch(`${base}/api/admin/orders/17/fulfillment`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/orders/17/fulfillment`, { headers: customer })).status, 403);
    assert.equal((await fetch(`${base}/protected`, { method: 'POST' })).status, 401);
    assert.equal((await fetch(`${base}/protected`, { method: 'POST', headers: customer })).status, 403);
    assert.equal((await fetch(`${base}/protected`, { method: 'POST', headers: admin })).status, 200);
    assert.equal((await fetch(`${base}/api/admin/orders/17/fulfillment`, { method: 'PUT', headers: admin })).status, 400);
    role = 'comum';
    assert.equal((await fetch(`${base}/protected`, { method: 'POST', headers: admin })).status, 403);
    role = 'admin';
    assert.equal((await (await fetch(`${base}/api/admin/orders/17/fulfillment`, { headers: admin })).json()).status, 'NOT_RECORDED');
    assert.equal((await write(admin, 'DELIVERED')).status, 409);
    assert.equal((await write(admin, 'PENDING')).status, 200);
    assert.equal((await write(admin, 'PREPARING')).status, 200);
    assert.equal((await write(admin, 'SHIPPED')).status, 200);
    assert.equal((await write(admin, 'DELIVERED')).status, 200);
    assert.equal((await write(admin, 'CANCELLED')).status, 409);
    const result = await (await fetch(`${base}/api/admin/orders/17/fulfillment`, { headers: admin })).json();
    assert.equal(result.history.length, 4);
    assert.deepEqual(order, { order_id: 17, payment_status: 'PAID', stock: 5 });
    fulfillment = 'PREPARING';
    assert.equal((await write(admin, 'CANCELLED')).status, 200);
    assert.equal((await write(admin, 'SHIPPED')).status, 409);
    assert.deepEqual(order, { order_id: 17, payment_status: 'PAID', stock: 5 });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    db.User.findByPk = original.findUser;
    db.Order.findByPk = original.findOrder;
    db.sequelize.query = original.query;
    db.sequelize.transaction = original.transaction;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    await db.sequelize.close();
  }
});
