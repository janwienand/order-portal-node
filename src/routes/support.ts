import { Router } from 'express';

const router = Router();

router.get('/support/contact', (req, res) => {
  const subject = (req.query.subject as string) || '';
  res.send(`
    <html>
      <body>
        <h1>Contact Support</h1>
        <form method="POST" action="/support/contact">
          <label>Subject <input type="text" name="subject" value="${subject}" /></label>
          <label>Message <textarea name="message"></textarea></label>
          <button type="submit">Send</button>
        </form>
      </body>
    </html>
  `);
});

router.post('/support/contact', (req, res) => {
  const subject = req.body.subject || '';
  const message = req.body.message || '';

  res.send(`
    <html>
      <body>
        <h1>Thanks for reaching out</h1>
        <p>Subject: ${subject}</p>
        <p>We received your message and will respond shortly.</p>
        <p><a href="/products">Back to catalogue</a></p>
      </body>
    </html>
  `);
});

export default router;
