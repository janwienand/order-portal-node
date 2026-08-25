import { Router } from 'express';
import marked = require('marked');
import { db } from '../db';

const router = Router();

router.get('/products', (req, res) => {
  const search = (req.query.search as string) || '';
  const view = req.query.view as string;

  if (view) {
    res.setHeader('X-View-Mode', view);
  }

  const sql = search
    ? `SELECT * FROM products WHERE name LIKE '%${search}%' OR description LIKE '%${search}%'`
    : `SELECT * FROM products`;

  db.all(sql, (err, products: any[]) => {
    if (err) {
      res.status(500).send('Query failed');
      return;
    }

    const recent = products.map((p) => p.id).join(',');
    res.cookie('recentlyViewed', recent);

    if (search && products.length === 0) {
      res.send(
        `<html><body><p>No products found matching "${search}"</p><p><a href="/products">Back to catalogue</a></p></body></html>`
      );
      return;
    }

    res.render('products', { products, search });
  });
});

router.get('/products/:id', (req, res) => {
  const source = req.query.source as string;
  if (source) {
    res.setHeader('X-Product-Source', source);
  }

  db.get(`SELECT * FROM products WHERE id = ${req.params.id}`, (err, product: any) => {
    if (err || !product) {
      res.status(404).send('Product not found');
      return;
    }

    res.cookie('lastViewedProduct', product.id, { secure: true, httpOnly: true, sameSite: 'strict' });

    const descriptionHtml = marked(product.description || '');
    res.render('product-detail', { product, descriptionHtml });
  });
});

export default router;
