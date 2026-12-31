import jwt from 'jsonwebtoken';
import db from '../models/index.js';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const match = authHeader?.match(/^Bearer\s+(\S+)$/i);
  const token = match?.[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err || !Number.isSafeInteger(user?.user_id) || user.user_id < 1) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

export const requireUser = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.user.user_id, {
      attributes: ['user_id', 'tipo_usuario'],
    });
    if (!user) return res.status(403).json({ message: 'Utilizador não encontrado. Inicie sessão novamente.' });
    return next();
  } catch (error) {
    console.error('Erro ao verificar utilizador:', error);
    return res.status(500).json({ message: 'Não foi possível verificar a sessão.' });
  }
};

export const requireAdmin = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.user.user_id, {
      attributes: ['user_id', 'tipo_usuario'],
    });
    if (!user || user.tipo_usuario !== 'admin') {
      return res.status(403).json({ message: 'Acesso reservado a administradores.' });
    }
    return next();
  } catch (error) {
    console.error('Erro ao verificar permissões:', error);
    return res.status(500).json({ message: 'Não foi possível verificar as permissões.' });
  }
};

export const adminForWrites = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  return authenticateToken(req, res, () => requireAdmin(req, res, next));
};
