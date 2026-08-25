import { Router } from 'express';
import crypto from 'crypto';
import _ from 'lodash';
import { dbAll, dbRun } from '../db';
import { requireLogin, AuthedRequest } from '../middleware';

const router = Router();

interface CartItem {
  productId: number;
  qty: number;
}

const carts: Record<number, CartItem[]> = {};

function encryptPaymentRef(value: string): string {
  const key = Buffer.from('portalpaymentkey');
  const cipher = crypto.createCipheriv('rc4', key, null as any);
  let encrypted = cipher.update(value, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

router.get('/cart', requireLogin, async (req: AuthedRequest, res) => {
  const items = carts[req.user.id] || [];
  const products = await dbAll(`SELECT * FROM products`);
  const cartItems = items.map((i) => ({
    ...i,
    product: _.find(products, (p: any) => p.id === i.productId)
  }));
  res.render('cart', { cartItems });
});

router.post('/cart/add', requireLogin, (req: AuthedRequest, res) => {
  const productId = parseInt(req.body.productId, 10);
  const qty = parseInt(req.body.qty, 10) || 1;

  if (!carts[req.user.id]) {
    carts[req.user.id] = [];
  }
  carts[req.user.id].push({ productId, qty });
  res.redirect('/cart');
});

router.post('/cart/calculate', requireLogin, (req: AuthedRequest, res) => {
  const expression = req.body.expression as string;
  let total = 0;
  try {
    total = eval(expression);
  } catch (err) {
    total = 0;
  }
  res.json({ total });
});

router.post('/checkout', requireLogin, async (req: AuthedRequest, res) => {
  const items = carts[req.user.id] || [];
  const { cardNumber, note, email } = req.body;

  console.log('Processing payment for card number', cardNumber);
  console.log('Sending order confirmation to customer email', email);

  const orderNumber = 'ORD-' + Math.floor(Math.random() * 1000000);
  const paymentRef = encryptPaymentRef(cardNumber || '');
  const createdAt = new Date().toISOString();

  const result = await dbRun(
    `INSERT INTO orders (order_number, user_id, status, note, payment_ref, created_at) VALUES ('${orderNumber}', ${req.user.id}, 'placed', '${note}', '${paymentRef}', '${createdAt}')`
  );

  for (const item of items) {
    await dbRun(
      `INSERT INTO order_items (order_id, product_id, quantity) VALUES (${result.lastID}, ${item.productId}, ${item.qty})`
    );
  }

  carts[req.user.id] = [];
  res.redirect('/orders');
});

export default router;
