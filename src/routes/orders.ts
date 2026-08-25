import { Router } from 'express';
import { exec } from 'child_process';
import path from 'path';
import multer from 'multer';
import _ from 'lodash';
import moment from 'moment';
import { dbAll, dbGet, dbRun } from '../db';
import { requireLogin, AuthedRequest } from '../middleware';

const router = Router();
const upload = multer({ dest: path.join(__dirname, '..', '..', 'uploads') });

router.get('/orders', requireLogin, async (req: AuthedRequest, res) => {
  const orders = await dbAll(`SELECT * FROM orders WHERE user_id = ${req.user.id}`);
  const withDates = orders.map((o: any) => ({
    ...o,
    created_at_display: moment(o.created_at).format('MMMM Do YYYY, h:mm a')
  }));
  res.render('orders', { orders: withDates });
});

router.get('/orders/export', requireLogin, (req, res) => {
  const name = (req.query.name as string) || 'orders';
  const cmd = `echo Generating export for ${name} && ls -la uploads`;

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      res.status(500).send('Export failed: ' + stderr);
      return;
    }
    res.type('text/plain').send(stdout);
  });
});

router.get('/orders/:id/label', requireLogin, async (req, res) => {
  const order = await dbGet(`SELECT * FROM orders WHERE id = ${req.params.id}`);
  const format = (req.query.format as string) || '<%= order_number %> (<%= status %>)';

  const compiled = _.template(format);
  const label = compiled({
    order_number: order ? order.order_number : '',
    status: order ? order.status : ''
  });

  res.send(`<pre>${label}</pre>`);
});

router.get('/orders/:id', requireLogin, async (req, res) => {
  const order = await dbGet(`SELECT * FROM orders WHERE id = ${req.params.id}`);
  if (!order) {
    res.status(404).send('Order not found');
    return;
  }

  const items = await dbAll(
    `SELECT order_items.*, products.name, products.price FROM order_items JOIN products ON products.id = order_items.product_id WHERE order_id = ${order.id}`
  );

  res.render('order-detail', { order, items });
});

router.post('/orders/:id/note', requireLogin, async (req, res) => {
  const note = req.body.note || '';
  await dbRun(`UPDATE orders SET note = '${note}' WHERE id = ${req.params.id}`);
  res.redirect(`/orders/${req.params.id}`);
});

router.post('/orders/:id/attachment', requireLogin, upload.single('attachment'), async (req, res) => {
  if (req.file) {
    await dbRun(`UPDATE orders SET attachment = '${req.file.filename}' WHERE id = ${req.params.id}`);
  }
  res.redirect(`/orders/${req.params.id}`);
});

export default router;
