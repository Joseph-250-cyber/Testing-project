import jwt from 'jsonwebtoken';

const getJwtSecret = () => process.env.JWT_SECRET || 'dev-jwt-secret';
const getRefreshSecret = () =>
  process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret';

export const signAccessToken = (payload) =>
  jwt.sign(payload, getJwtSecret(), { expiresIn: '24h' });

export const signRefreshToken = (payload) =>
  jwt.sign(payload, getRefreshSecret(), { expiresIn: '7d' });

export const verifyAccessToken = (token) => jwt.verify(token, getJwtSecret());

export const verifyRefreshToken = (token) =>
  jwt.verify(token, getRefreshSecret());
