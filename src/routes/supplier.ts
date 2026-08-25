import { Router } from 'express';
import axios from 'axios';
import { requireLogin } from '../middleware';

const router = Router();

router.get('/supplier/check-stock', requireLogin, async (req, res) => {
  const url = req.query.url as string;

  try {
    const response = await axios.get(url);
    res.send(`<pre>${JSON.stringify(response.data)}</pre>`);
  } catch (err) {
    res.status(500).send('Could not reach supplier');
  }
});

export default router;
