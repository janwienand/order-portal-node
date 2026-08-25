import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { dbAll } from '../db';
import { requireLogin } from '../middleware';

const router = Router();
const logsDir = path.join(__dirname, '..', '..', 'logs');

router.get('/admin/users', requireLogin, async (req, res) => {
  const users = await dbAll(`SELECT * FROM users`);
  res.render('admin', { users });
});

router.get('/admin/logs', requireLogin, (req, res) => {
  const file = (req.query.file as string) || 'app.log';
  const filePath = path.join(logsDir, file);

  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      res.status(404).send('Log not found');
      return;
    }
    res.type('text/plain').send(data);
  });
});

export default router;
