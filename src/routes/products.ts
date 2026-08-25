import { Router } from 'express';
import marked = require('marked');
import { dbAll, dbGet } from '../db';

const router = Router();

router.get('/products', async (req, res) => {
  const search = (req.query.search as string) || '';
  const view = req.query.view as string;

  if (view) {
    res.setHeader('X-View-Mode', view);
  }

  const sql = search
    ? `SELECT * FROM products WHERE name LIKE '%${search}%' OR description LIKE '%${search}%'`
    : `SELECT * FROM products`;

  const products = await dbAll(sql);

  if (search && products.length === 0) {
    res.send(
      `<html><body><p>No products found matching "${search}"</p><p><a href="/products">Back to catalogue</a></p></body></html>`
    );
    return;
  }

  res.render('products', { products, search });
});

router.get('/products/:id', async (req, res) => {
  const source = req.query.source as string;
  if (source) {
    res.setHeader('X-Product-Source', source);
  }

  const product = await dbGet(`SELECT * FROM products WHERE id = ${req.params.id}`);
  if (!product) {
    res.status(404).send('Product not found');
    return;
  }

  const descriptionHtml = marked(product.description || '');
  res.render('product-detail', { product, descriptionHtml });
});

export default router;
