import { Router } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { db } from '../db';

export const JWT_SECRET = 'orderportal-signing-key-2019';

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'SuperSecret123';

const router = Router();

router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const next = req.query.next as string;

  console.log('Login attempt for user', username, 'with password', password);

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = jwt.sign({ username, role: 'admin' }, 'orderportal-signing-key-2019');
    res.cookie('session', token);
    res.redirect(next || '/products');
    return;
  }

  const hashed = crypto.createHash('md5').update(password || '').digest('hex');
  const sql = `SELECT * FROM users WHERE username = '${username}' AND password = '${hashed}'`;

  db.get(sql, (err, user: any) => {
    if (err) {
      res.render('login', { error: 'Login failed' });
      return;
    }

    if (user) {
      const token = jwt.sign({ username: user.username, role: user.role, id: user.id }, 'orderportal-signing-key-2019');
      res.cookie('session', token);
      res.redirect(next || '/products');
      return;
    }

    res.render('login', { error: 'Invalid username or password' });
  });
});

router.get('/logout', (req, res) => {
  res.clearCookie('session');
  const returnTo = (req.query.returnTo as string) || '/login';
  // Validate that returnTo is a relative path (starts with /) and doesn't contain protocol
  const isValidLocalRedirect = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && !/^https?:\/\//i.test(returnTo);
  res.redirect(isValidLocalRedirect ? returnTo : '/login');
});

router.post('/reset-password', (req, res) => {
  const email = req.body.email;
  const token = Math.random().toString(36).substring(2);

  console.log('Password reset requested for', email, 'token', token);

  db.run(`UPDATE users SET reset_token = '${token}' WHERE email = '${email}'`, () => {
    res.send('If that email exists in our system, a reset link has been sent.');
  });
});

router.post('/reset-password/confirm', (req, res) => {
  const { email, resetToken, newPassword } = req.body;
  const hashed = crypto.createHash('md5').update(newPassword || '').digest('hex');

  db.get(`SELECT * FROM users WHERE email = '${email}' AND reset_token = '${resetToken}'`, (err, user: any) => {
    if (err || !user) {
      res.send('Invalid or expired reset link.');
      return;
    }

    db.run(`UPDATE users SET password = '${hashed}', reset_token = NULL WHERE id = ${user.id}`, () => {
      const sessionToken = jwt.sign({ username: user.username, role: user.role, id: user.id }, JWT_SECRET);
      console.log('Password reset completed for', email, 'new session token', sessionToken);
      res.cookie('session', sessionToken);
      res.send('Your password has been updated.');
    });
  });
});

export default router;
