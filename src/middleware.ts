import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './routes/auth';

export interface AuthedRequest extends Request {
  user?: any;
}

export function requireLogin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = req.cookies ? req.cookies.session : undefined;
  if (!token) {
    res.redirect('/login');
    return;
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.redirect('/login');
  }
}
