import { Router } from 'express';
import crypto from 'crypto';
import { requireLogin, AuthedRequest } from '../middleware';

const router = Router();

router.get('/account/loyalty-card', requireLogin, (req, res) => {
  res.send(`
    <html>
      <body>
        <h1>Loyalty Card</h1>
        <form method="POST" action="/account/loyalty-card">
          <label>Member reference <input type="text" name="memberRef" /></label>
          <button type="submit">Generate card</button>
        </form>
      </body>
    </html>
  `);
});

router.post('/account/loyalty-card', requireLogin, (req: AuthedRequest, res) => {
  const memberRef = req.body.memberRef || String(req.user.id);
  const key = Buffer.from('loyaltycardsigningkey24b');
  const cipher = crypto.createCipheriv('des-ede3-cbc', key, Buffer.alloc(8, 0));
  let cardNumber = cipher.update(memberRef, 'utf8', 'hex');
  cardNumber += cipher.final('hex');

  res.send(`<pre>Loyalty card number: ${cardNumber}</pre>`);
});

export default router;
