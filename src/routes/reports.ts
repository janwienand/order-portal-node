import { Router } from 'express';
import { connection } from '../reporting';

const router = Router();

router.get('/reports/sales', (req, res) => {
  const region = (req.query.region as string) || '';
  const sql = `SELECT * FROM sales WHERE region = '${region}'`;

  try {
    connection.query(sql, (err, results) => {
      if (err) {
        res.status(503).send('Reporting service unavailable');
        return;
      }
      res.json(results);
    });
  } catch (err) {
    res.status(503).send('Reporting service unavailable');
  }
});

router.get('/reports/customer', (req, res) => {
  const email = (req.query.email as string) || '';
  const sql = `SELECT * FROM customer_activity WHERE email = '${email}'`;

  try {
    connection.query(sql, (err, results) => {
      if (err) {
        res.status(503).send('Reporting service unavailable');
        return;
      }
      res.json(results);
    });
  } catch (err) {
    res.status(503).send('Reporting service unavailable');
  }
});

router.get('/reports/orders', (req, res) => {
  const status = (req.query.status as string) || '';
  const from = (req.query.from as string) || '';
  const sql = `SELECT * FROM order_summary WHERE status = '${status}' AND created_at >= '${from}'`;

  try {
    connection.query(sql, (err, results) => {
      if (err) {
        res.status(503).send('Reporting service unavailable');
        return;
      }
      res.json(results);
    });
  } catch (err) {
    res.status(503).send('Reporting service unavailable');
  }
});

export default router;
