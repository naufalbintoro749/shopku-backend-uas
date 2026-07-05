require('dotenv').config({ path: '.env.railway' });
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'railway',
    multipleStatements: true
  });

  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('user','admin') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      category VARCHAR(100) NOT NULL,
      price INT NOT NULL,
      originalPrice INT NOT NULL,
      stock INT NOT NULL DEFAULT 0,
      sold INT NOT NULL DEFAULT 0,
      rating DECIMAL(2,1) NOT NULL DEFAULT 4.0,
      image TEXT NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id VARCHAR(50) PRIMARY KEY,
      user_id INT NOT NULL,
      total INT NOT NULL,
      shipping_name VARCHAR(100) NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_phone VARCHAR(20) NOT NULL,
      payment VARCHAR(50) NOT NULL,
      status ENUM('Diproses','Dikirim','Selesai','Dibatalkan') NOT NULL DEFAULT 'Diproses',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id VARCHAR(50) NOT NULL,
      product_id INT NOT NULL,
      name VARCHAR(200) NOT NULL,
      price INT NOT NULL,
      image TEXT,
      qty INT NOT NULL DEFAULT 1,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS wishlists (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_wishlist (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);
  console.log('Tables created!');

  // Seed products
  const [existing] = await conn.query('SELECT COUNT(*) as count FROM products');
  if (existing[0].count === 0) {
    await conn.query(`
      INSERT INTO products (name,category,price,originalPrice,stock,sold,rating,image,description) VALUES
      ('Sepatu Sneakers Casual','Sepatu',350000,450000,20,150,4.5,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop','Sepatu sneakers casual yang nyaman.'),
      ('Kaos Polos Premium','Pakaian',85000,120000,50,320,4.3,'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop','Kaos polos premium berbahan cotton combed 30s.'),
      ('Tas Ransel Laptop','Tas',275000,350000,15,89,4.7,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop','Tas ransel multifungsi dengan kompartemen laptop 15 inch.'),
      ('Jam Tangan Digital','Aksesoris',195000,250000,30,210,4.2,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop','Jam tangan digital sporty dengan fitur stopwatch.'),
      ('Celana Jogger Pria','Pakaian',145000,180000,25,175,4.4,'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=400&h=400&fit=crop','Celana jogger pria berbahan fleece.'),
      ('Headphone Wireless','Elektronik',450000,600000,10,67,4.6,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop','Headphone wireless dengan noise cancelling.'),
      ('Sandal Slide Karet','Sepatu',65000,90000,40,430,4.1,'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=400&h=400&fit=crop','Sandal slide berbahan karet premium.'),
      ('Kemeja Flannel','Pakaian',165000,220000,18,95,4.5,'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400&h=400&fit=crop','Kemeja flannel motif kotak-kotak.'),
      ('Topi Baseball Cap','Aksesoris',75000,100000,35,280,4.0,'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400&h=400&fit=crop','Topi baseball cap bahan canvas.'),
      ('Smartwatch Fitness','Elektronik',850000,1100000,8,42,4.8,'https://images.unsplash.com/photo-1544117519-31a4b719223d?w=400&h=400&fit=crop','Smartwatch dengan monitor detak jantung dan GPS.'),
      ('Dompet Kulit Pria','Aksesoris',120000,160000,22,190,4.3,'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400&h=400&fit=crop','Dompet kulit pria slim design.'),
      ('Tas Selempang Mini','Tas',135000,175000,28,145,4.4,'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop','Tas selempang mini yang stylish dan fungsional.');
    `);
    console.log('Products seeded!');
  }

  await conn.end();
  console.log('Done!');
})().catch(e => { console.error(e.message); process.exit(1); });
