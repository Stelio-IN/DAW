import db from '../models/index.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { sessionRevision } from '../middleware/authMiddleware.js';

const User = db.User;

const publicUser = ({ user_id, username, email, tipo_usuario }) => ({
  user_id, username, email, tipo_usuario,
});

const session = user => ({
  token: jwt.sign({
    user_id: user.user_id, tipo_usuario: user.tipo_usuario, revision: sessionRevision(user),
  }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: publicUser(user),
});

const createUser = async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    const user = await User.create({
      username: req.body.username,
      email: req.body.email,
      password: hashedPassword,
      tipo_usuario: 'comum',
    });

    res.status(201).json({
      message: 'Usuário criado com sucesso',
      user: { user_id: user.user_id, username: user.username, email: user.email, tipo_usuario: user.tipo_usuario },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ message: 'Senha inválida' });

  res.json(session(user));
};

const getUserProfile = async (req, res) => {
  res.json(publicUser(req.account));
};

const updateProfile = async (req, res) => {
  const { username, email, currentPassword, newPassword } = req.body ?? {};
  if (typeof username !== 'string' || !username.trim() || username.trim().length > 255 ||
      typeof email !== 'string' || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Indique um nome e um e-mail válidos.' });
  }
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ message: 'Confirme a palavra-passe actual.' });
  }
  if (newPassword !== undefined && (typeof newPassword !== 'string' ||
      newPassword.length < 8 || Buffer.byteLength(newPassword) > 72)) {
    return res.status(400).json({ message: 'A nova palavra-passe deve ter pelo menos 8 caracteres e até 72 bytes.' });
  }
  try {
    const user = req.account;
    if (!await bcrypt.compare(currentPassword, user.password)) {
      return res.status(422).json({ message: 'A palavra-passe actual está incorrecta.' });
    }
    const changes = { username: username.trim(), email: email.trim() };
    if (newPassword) changes.password = await bcrypt.hash(newPassword, 10);
    const result = await db.sequelize.transaction(async transaction => {
      const record = await User.findByPk(req.user.user_id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!record || sessionRevision(record) !== sessionRevision(user)) return null;
      await record.update(changes, { transaction });
      return session(record);
    });
    if (!result) return res.status(409).json({ message: 'O perfil mudou. Recarregue a página.' });
    return res.json(result);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Este e-mail já está em uso.' });
    }
    return res.status(500).json({ message: 'Não foi possível actualizar o perfil.' });
  }
};

export default { createUser, loginUser, getUserProfile, updateProfile };
