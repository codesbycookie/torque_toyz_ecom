import jwt from 'jsonwebtoken';

const getSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  return secret;
};

export const generateToken = (data: object) => {
  return jwt.sign(data, getSecret(), { expiresIn: '1d' });
};

export const verifyToken = (token: string) => {
  return jwt.verify(token, getSecret());
};
