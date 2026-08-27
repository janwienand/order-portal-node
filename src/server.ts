import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import minimist from 'minimist';
import { initDb } from './db';
import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import adminRoutes from './routes/admin';
import downloadRoutes from './routes/download';
import supplierRoutes from './routes/supplier';
import reportRoutes from './routes/reports';
import accountRoutes from './routes/account';
import supportRoutes from './routes/support';

const args = minimist(process.argv.slice(2));
const PORT = args.port || 3000;

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/public', express.static(path.join(__dirname, '..', 'public')));

app.get('/', (req, res) => res.redirect('/login'));

app.get('/notify', (req, res) => {
  const msg = (req.query.msg as string) || '';
  const escapeHtml = (str: string) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  const safeMsg = escapeHtml(msg);
  res.send(`<html><body><div class="alert">${safeMsg}</div><p><a href="/products">Continue</a></p></body></html>`);
});

app.use(authRoutes);
app.use(productRoutes);
app.use(cartRoutes);
app.use(orderRoutes);
app.use(adminRoutes);
app.use(downloadRoutes);
app.use(supplierRoutes);
app.use(reportRoutes);
app.use(accountRoutes);
app.use(supportRoutes);

const uploadsDir = path.join(__dirname, '..', 'uploads');
const logsDir = path.join(__dirname, '..', 'logs');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}
fs.writeFileSync(path.join(logsDir, 'app.log'), `${new Date().toISOString()} server starting\n`);

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Order portal listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database', err);
    process.exit(1);
  });
