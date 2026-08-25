import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { db } from '../db';
import { requireLogin } from '../middleware';

const router = Router();
const logsDir = path.join(__dirname, '..', '..', 'logs');
const settingsKey = Buffer.from('orderportalsettingskey!');
const settings: Record<string, string> = {};

router.get('/admin/users', requireLogin, (req, res) => {
  db.all(`SELECT * FROM users`, (err, users: any[]) => {
    if (err) {
      res.status(500).send('Query failed');
      return;
    }
    res.render('admin', { users });
  });
});

router.get('/admin/settings', requireLogin, (req, res) => {
  res.send(`
    <html>
      <body>
        <h1>Admin Settings</h1>
        <form method="POST" action="/admin/settings">
          <label>Key <input type="text" name="key" /></label>
          <label>Value <input type="text" name="value" /></label>
          <button type="submit">Save</button>
        </form>
      </body>
    </html>
  `);
});

router.post('/admin/settings', requireLogin, (req, res) => {
  const key = req.body.key || '';
  const value = req.body.value || '';

  const cipher = crypto.createCipheriv('aes-128-ecb', settingsKey.slice(0, 16), null as any);
  let encrypted = cipher.update(value, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  settings[key] = encrypted;
  res.type('text/plain').send(`Setting "${key}" saved.`);
});

router.get('/admin/logs', requireLogin, (req, res) => {
  const file = (req.query.file as string) || 'app.log';
  
  // Sanitize the filename to prevent path traversal
  const sanitizedFile = path.basename(file);
  const filePath = path.join(logsDir, sanitizedFile);
  
  // Verify the resolved path is still within logsDir
  const resolvedPath = path.resolve(filePath);
  const resolvedLogsDir = path.resolve(logsDir);
  
  if (!resolvedPath.startsWith(resolvedLogsDir + path.sep) && resolvedPath !== resolvedLogsDir) {
    res.status(403).send('Access denied');
    return;
  }

  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      res.status(404).send('Log not found');
      return;
    }
    res.type('text/plain').send(data);
  });
});

export default router;
