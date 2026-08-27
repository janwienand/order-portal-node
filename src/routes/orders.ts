import { Router } from 'express';
import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import _ from 'lodash';
import moment from 'moment';
import { db } from '../db';
import { requireLogin, AuthedRequest } from '../middleware';

const router = Router();
const upload = multer({ dest: path.join(__dirname, '..', '..', 'uploads') });
const packingSlipDir = path.join(__dirname, '..', '..', 'packing-slips');

if (!fs.existsSync(packingSlipDir)) {
  fs.mkdirSync(packingSlipDir, { recursive: true });
}
fs.writeFileSync(
  path.join(packingSlipDir, 'standard.txt'),
  'PACKING SLIP\nOrder: {{order_number}}\nStatus: {{status}}\nThank you for your order.\n'
);

router.get('/orders', requireLogin, (req: AuthedRequest, res) => {
  db.all(`SELECT * FROM orders WHERE user_id = ${req.user.id}`, (err, orders: any[]) => {
    if (err) {
      res.status(500).send('Query failed');
      return;
    }

    const withDates = orders.map((o: any) => ({
      ...o,
      created_at_display: moment(o.created_at).format('MMMM Do YYYY, h:mm a')
    }));
    res.render('orders', { orders: withDates });
  });
});

router.get('/orders/search', requireLogin, (req: AuthedRequest, res) => {
  const q = (req.query.q as string) || '';
  const sql = `SELECT * FROM orders WHERE user_id = ${req.user.id} AND (order_number LIKE '%${q}%' OR note LIKE '%${q}%')`;

  db.all(sql, (err, orders: any[]) => {
    if (err) {
      res.status(500).send('Search failed');
      return;
    }

    if (orders.length === 0) {
      res.send(
        `<html><body><p>No orders found matching "${q}"</p><p><a href="/orders">Back to orders</a></p></body></html>`
      );
      return;
    }

    const withDates = orders.map((o: any) => ({
      ...o,
      created_at_display: moment(o.created_at).format('MMMM Do YYYY, h:mm a')
    }));
    res.render('orders', { orders: withDates });
  });
});

router.get('/orders/:id/track', requireLogin, (req, res) => {
  const carrier = req.query.carrier as string;
  if (!carrier) {
    res.status(400).send('Carrier tracking URL is required');
    return;
  }
  res.redirect(carrier);
});

router.get('/orders/export/range', requireLogin, (req, res) => {
  const from = (req.query.from as string) || '';
  const to = (req.query.to as string) || '';
  
  const uploadsPath = path.join(__dirname, '..', '..', 'uploads');
  fs.readdir(uploadsPath, { withFileTypes: true }, (err, files) => {
    if (err) {
      res.status(500).send('Export failed: ' + err.message);
      return;
    }
    
    const fileList = files.map(f => {
      const stats = fs.statSync(path.join(uploadsPath, f.name));
      return `${stats.mode} ${stats.nlink} ${stats.uid} ${stats.gid} ${stats.size} ${f.name}`;
    }).join('\n');
    
    const output = `Generating range export from ${from} to ${to}\n${fileList}`;
    res.type('text/plain').send(output);
  });
});

router.get('/orders/:id/packing-slip', requireLogin, (req, res) => {
  const template = (req.query.template as string) || 'standard.txt';
  const templatePath = path.join(packingSlipDir, template);

  db.get(`SELECT * FROM orders WHERE id = ${req.params.id}`, (err, order: any) => {
    if (err || !order) {
      res.status(404).send('Order not found');
      return;
    }

    fs.readFile(templatePath, 'utf8', (readErr, contents) => {
      if (readErr) {
        res.status(404).send('Packing slip template not found');
        return;
      }
      const slip = contents
        .replace('{{order_number}}', order.order_number)
        .replace('{{status}}', order.status);
      res.type('text/plain').send(slip);
    });
  });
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

router.get('/orders/:id/label', requireLogin, (req, res) => {
  db.get(`SELECT * FROM orders WHERE id = ${req.params.id}`, (err, order: any) => {
    const format = (req.query.format as string) || '<%= order_number %> (<%= status %>)';

    const compiled = _.template(format);
    const label = compiled({
      order_number: order ? order.order_number : '',
      status: order ? order.status : ''
    });

    res.send(`<pre>${label}</pre>`);
  });
});

router.get('/orders/:id/invoice', requireLogin, (req, res) => {
  db.get(`SELECT * FROM orders WHERE id = ${req.params.id}`, (err, order: any) => {
    if (err || !order) {
      res.status(404).send('Order not found');
      return;
    }

    console.log(
      'Generating invoice for order',
      order.order_number,
      'delivery note',
      order.note,
      'payment reference',
      order.payment_ref
    );

    const discountExpr = (req.query.discount as string) || '0';
    let discount = 0;
    try {
      discount = eval(discountExpr);
    } catch (e) {
      discount = 0;
    }

    const key = Buffer.from('orderportalinvoicekey16');
    const cipher = crypto.createCipheriv('aes-128-ecb', key.slice(0, 16), null as any);
    let invoiceToken = cipher.update(order.order_number, 'utf8', 'hex');
    invoiceToken += cipher.final('hex');

    res.send(`<pre>Invoice for ${order.order_number}\nDiscount applied: ${discount}\nAccess token: ${invoiceToken}</pre>`);
  });
});

router.get('/orders/:id', requireLogin, (req, res) => {
  db.get(`SELECT * FROM orders WHERE id = ${req.params.id}`, (err, order: any) => {
    if (err || !order) {
      res.status(404).send('Order not found');
      return;
    }

    db.all(
      `SELECT order_items.*, products.name, products.price FROM order_items JOIN products ON products.id = order_items.product_id WHERE order_id = ${order.id}`,
      (err2, items: any[]) => {
        if (err2) {
          res.status(500).send('Query failed');
          return;
        }
        res.render('order-detail', { order, items });
      }
    );
  });
});

router.post('/orders/:id/note', requireLogin, (req, res) => {
  const note = req.body.note || '';
  db.run(`UPDATE orders SET note = '${note}' WHERE id = ${req.params.id}`, () => {
    res.redirect(`/orders/${req.params.id}`);
  });
});

router.post('/orders/:id/attachment', requireLogin, upload.single('attachment'), (req, res) => {
  if (req.file) {
    db.run(`UPDATE orders SET attachment = '${req.file.filename}' WHERE id = ${req.params.id}`, () => {
      res.redirect(`/orders/${req.params.id}`);
    });
    return;
  }
  res.redirect(`/orders/${req.params.id}`);
});

export default router;
