import jwt from 'jsonwebtoken';
import db from '../models/index.js';
import { createHmac } from 'node:crypto';

// A alteração do e-mail ou da palavra-passe invalida as sessões anteriores.
export const sessionRevision = user => createHmac('sha256', process.env.JWT_SECRET)
  .update(JSON.stringify(['profile', user.user_id, user.email, user.password]))
  .digest('base64url');

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const match = authHeader?.match(/^Bearer\s+(\S+)$/i);
  const token = match?.[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, async (err, user) => {
    if (err || !Number.isSafeInteger(user?.user_id) || user.user_id < 1) return res.sendStatus(403);
    try {
      const account = await db.User.findByPk(user.user_id);
      if (!account) return res.sendStatus(403);
      const stale = user.revision ? user.revision !== sessionRevision(account)
        : account.updatedAt && user.iat * 1000 <= account.updatedAt.getTime();
      if (stale) return res.sendStatus(401);
      req.user = user;
      req.account = account;
      next();
    } catch {
      return res.status(500).json({ message: 'Não foi possível verificar a sessão.' });
    }
  });
};

export const requireUser = (req, res, next) => {
  if (!req.account) return res.sendStatus(403);
  return next();
};

export const requireAdmin = (req, res, next) => {
  if (req.account?.tipo_usuario !== 'admin') {
    return res.status(403).json({ message: 'Acesso reservado a administradores.' });
  }
  return next();
};

export const adminForWrites = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  return authenticateToken(req, res, () => requireAdmin(req, res, next));
};
