import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { requireLogin } from '../middleware';

const router = Router();
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

router.get('/download', requireLogin, (req, res) => {
  const file = req.query.file as string;
  const filePath = path.join(uploadsDir, file);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.status(404).send('File not found');
      return;
    }
    res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
    res.send(data);
  });
});

export default router;
