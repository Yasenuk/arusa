import type { RequestHandler } from 'express';

export const noStore: RequestHandler = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};