import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import bcrypt from 'bcrypt';
process.env.NODE_ENV = 'test';
const { default: db } = await import('../models/index.js');
const { default: routes } = await import('../routes/userRoutes.js');

for (const role of ['admin', 'comum']) {
  test('profile updates only the signed-in ' + role + ' account', async t => {
    const secret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'isolated-test-secret';
    const user = {
      user_id: 7, tipo_usuario: role, username: 'Ana', email: 'ana@example.org',
      password: await bcrypt.hash('previous-test-password', 4),
      async update(values) {
        if (values.email === 'taken@example.org') throw { name: 'SequelizeUniqueConstraintError' };
        Object.assign(this, values);
      },
    };
    t.mock.method(db.User, 'findByPk', async id => id === 7 ? user : null);
    t.mock.method(db.User, 'findOne', async ({ where }) => where.email === user.email ? user : null);
    t.mock.method(db.sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: true } }));
    const app = express().use(express.json()).use(routes);
    const server = await new Promise(resolve => {
      const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    });
    t.after(() => {
      server.close();
      if (secret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = secret;
    });
    const call = (path, method, body, token) => fetch('http://127.0.0.1:' + server.address().port + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    });
    const currentPassword = 'previous-test-password';
    const login = await call('/Entrar', 'POST', { email: user.email, password: currentPassword });
    const { token } = await login.json();
    const data = { username: 'Maria', email: 'maria@example.org', currentPassword };
    const update = values => call('/profile', 'PUT', { ...data, ...values }, token);
    assert.equal((await call('/profile', 'PUT', data)).status, 401);
    assert.equal((await update({ currentPassword: 'wrong' })).status, 422);
    assert.equal((await update({ email: 'invalid' })).status, 400);
    assert.equal((await update({ email: 'taken@example.org' })).status, 409);
    assert.equal((await update({ newPassword: 'short' })).status, 400);
    const result = await update({ user_id: 99, tipo_usuario: 'admin', newPassword: 'new-test-password' });
    assert.equal(result.status, 200);
    const saved = await result.json();
    assert.deepEqual(saved.user, { user_id: 7, username: 'Maria', email: data.email, tipo_usuario: role });
    assert.equal((await call('/profile', 'GET', undefined, token)).status, 401);
    assert.equal((await call('/profile', 'GET', undefined, saved.token)).status, 200);
    assert.equal((await call('/Entrar', 'POST', { email: data.email, password: currentPassword })).status, 401);
    assert.equal((await call('/Entrar', 'POST', { email: data.email, password: 'new-test-password' })).status, 200);
  });
}
