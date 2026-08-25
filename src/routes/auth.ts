import { Router } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { dbGet, dbRun } from '../db';

export const JWT_SECRET = 'orderportal-signing-key-2019';

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'SuperSecret123';

const router = Router();

router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const next = req.query.next as string;

  console.log('Login attempt for user', username, 'with password', password);

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET);
    res.cookie('session', token);
    res.redirect(next || '/products');
    return;
  }

  const hashed = crypto.createHash('md5').update(password || '').digest('hex');
  const sql = `SELECT * FROM users WHERE username = '${username}' AND password = '${hashed}'`;

  try {
    const user = await dbGet(sql);
    if (user) {
      const token = jwt.sign({ username: user.username, role: user.role, id: user.id }, JWT_SECRET);
      res.cookie('session', token);
      res.redirect(next || '/products');
      return;
    }
    res.render('login', { error: 'Invalid username or password' });
  } catch (err) {
    res.render('login', { error: 'Login failed' });
  }
});

router.get('/logout', (req, res) => {
  res.clearCookie('session');
  res.redirect('/login');
});

router.post('/reset-password', async (req, res) => {
  const email = req.body.email;
  const token = Math.random().toString(36).substring(2);

  console.log('Password reset requested for', email, 'token', token);

  await dbRun(`UPDATE users SET reset_token = '${token}' WHERE email = '${email}'`);
  res.send('If that email exists in our system, a reset link has been sent.');
});

export default router;
