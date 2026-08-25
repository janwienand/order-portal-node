import { Router } from 'express';
import https from 'https';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { requireLogin } from '../middleware';

const router = Router();
const catalogDir = path.join(__dirname, '..', '..', 'uploads');

router.get('/supplier/check-stock', requireLogin, (req, res) => {
  const url = req.query.url as string;

  https
    .get(url, (response) => {
      let data = '';
      response.on('data', (chunk) => {
        data += chunk;
      });
      response.on('end', () => {
        res.send(`<pre>${data}</pre>`);
      });
    })
    .on('error', () => {
      res.status(500).send('Could not reach supplier');
    });
});

router.get('/supplier/catalog', requireLogin, (req, res) => {
  const file = req.query.file as string;
  const filePath = path.join(catalogDir, file);

  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      res.status(404).send('Catalog file not found');
      return;
    }
    res.type('text/plain').send(data);
  });
});

router.get('/supplier/status', requireLogin, async (req, res) => {
  try {
    const response = await axios.get('https://status.example-suppliers.net/health');
    res.json({ status: response.data });
  } catch (err) {
    res.json({ status: 'unknown' });
  }
});

export default router;
