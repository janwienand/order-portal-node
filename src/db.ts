import sqlite3 from 'sqlite3';
import crypto from 'crypto';

export const db = new sqlite3.Database(':memory:');

export function dbAll(sql: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

export function dbGet(sql: string): Promise<any> {
  return new Promise((resolve, reject) => {
    db.get(sql, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

export function dbRun(sql: string): Promise<{ lastID: number }> {
  return new Promise((resolve, reject) => {
    db.run(sql, function (err) {
      if (err) reject(err);
      else resolve({ lastID: (this as any).lastID });
    });
  });
}

function md5(value: string): string {
  return crypto.createHash('md5').update(value).digest('hex');
}

export function initDb(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        password TEXT,
        email TEXT,
        role TEXT,
        reset_token TEXT
      )`);

      db.run(`CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        description TEXT,
        price REAL,
        stock INTEGER
      )`);

      db.run(`CREATE TABLE orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT,
        user_id INTEGER,
        status TEXT,
        note TEXT,
        payment_ref TEXT,
        attachment TEXT,
        created_at TEXT
      )`);

      db.run(`CREATE TABLE order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER,
        product_id INTEGER,
        quantity INTEGER
      )`);

      const userStmt = db.prepare(`INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)`);
      userStmt.run('admin', md5('admin123'), 'admin@orderportal.local', 'admin');
      userStmt.run('alice', md5('alice123'), 'alice@example.com', 'customer');
      userStmt.run('bob', md5('bob123'), 'bob@example.com', 'customer');
      userStmt.finalize();

      const productStmt = db.prepare(`INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)`);
      const products: [string, string, number, number][] = [
        ['Office Chair', 'Ergonomic office chair with adjustable lumbar support and armrests.', 189.99, 25],
        ['Standing Desk', 'Electric height-adjustable standing desk, oak finish.', 449.0, 12],
        ['Laptop Stand', 'Aluminum laptop stand with adjustable viewing angle.', 34.5, 60],
        ['Wireless Mouse', 'Bluetooth wireless mouse with silent click buttons.', 24.99, 100],
        ['Mechanical Keyboard', 'Tactile mechanical keyboard with RGB backlighting.', 89.99, 40],
        ['USB-C Hub', '7-in-1 USB-C hub with HDMI and card reader.', 39.99, 75],
        ['Monitor Arm', 'Dual monitor mounting arm, gas spring adjustable.', 79.0, 30],
        ['Desk Lamp', 'LED desk lamp with adjustable brightness and color temperature.', 29.99, 55],
        ['Whiteboard', 'Magnetic dry-erase whiteboard, 90x60cm.', 59.0, 20],
        ['Filing Cabinet', '3-drawer steel filing cabinet with lock.', 129.0, 15]
      ];
      products.forEach((p) => productStmt.run(p[0], p[1], p[2], p[3]));
      productStmt.finalize();

      db.run(
        `INSERT INTO orders (order_number, user_id, status, note, payment_ref, created_at) VALUES ('ORD-100234', 2, 'shipped', 'Please deliver to the loading dock.', 'a1b2c3d4e5', '2026-08-10T09:00:00Z')`
      );
      db.run(
        `INSERT INTO orders (order_number, user_id, status, note, payment_ref, created_at) VALUES ('ORD-100567', 3, 'processing', 'Leave at reception if no answer.', 'f6e5d4c3b2', '2026-08-18T14:30:00Z')`,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  });
}
