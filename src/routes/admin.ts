import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { db } from '../db';
import { requireLogin } from '../middleware';

const router = Router();
const logsDir = path.join(__dirname, '..', '..', 'logs');

router.get('/admin/users', requireLogin, (req, res) => {
  db.all(`SELECT * FROM users`, (err, users: any[]) => {
    if (err) {
      res.status(500).send('Query failed');
      return;
    }
    res.render('admin', { users });
  });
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
