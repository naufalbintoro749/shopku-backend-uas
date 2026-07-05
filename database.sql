-- ============================================================
-- ShopKu Database Schema + Seed Data
-- ============================================================

CREATE DATABASE IF NOT EXISTS shopku_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE shopku_db;

-- ── Users ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── Products ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(200) NOT NULL,
  category      VARCHAR(100) NOT NULL,
  price         INT NOT NULL,
  originalPrice INT NOT NULL,
  stock         INT NOT NULL DEFAULT 0,
  sold          INT NOT NULL DEFAULT 0,
  rating        DECIMAL(2,1) NOT NULL DEFAULT 4.0,
  image         TEXT NOT NULL,
  description   TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── Orders ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id                VARCHAR(50) PRIMARY KEY,
  user_id           INT NOT NULL,
  total             INT NOT NULL,
  shipping_name     VARCHAR(100) NOT NULL,
  shipping_address  TEXT NOT NULL,
  shipping_phone    VARCHAR(20) NOT NULL,
  payment           VARCHAR(50) NOT NULL,
  status            ENUM('Diproses','Dikirim','Selesai','Dibatalkan') NOT NULL DEFAULT 'Diproses',
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Order Items ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    VARCHAR(50) NOT NULL,
  product_id  INT NOT NULL,
  name        VARCHAR(200) NOT NULL,
  price       INT NOT NULL,
  image       TEXT,
  qty         INT NOT NULL DEFAULT 1,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Wishlists ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlists (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  product_id  INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_wishlist (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA
-- ============================================================

-- Admin user (password: admin123)
INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@shopku.com', '$2a$10$hqjGwWkiZrHKrJXNDhQqV.zBuN.zBO1lZruZkU2JJbBI1Zl324pp2', 'admin');

-- Products (12 items sesuai products.json)
INSERT INTO products (name, category, price, originalPrice, stock, sold, rating, image, description) VALUES
('Sepatu Sneakers Casual', 'Sepatu', 350000, 450000, 20, 150, 4.5,
 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
 'Sepatu sneakers casual yang nyaman untuk aktivitas sehari-hari. Bahan berkualitas tinggi dengan sol yang empuk.'),

('Kaos Polos Premium', 'Pakaian', 85000, 120000, 50, 320, 4.3,
 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
 'Kaos polos premium berbahan cotton combed 30s yang lembut dan adem. Tersedia berbagai warna.'),

('Tas Ransel Laptop', 'Tas', 275000, 350000, 15, 89, 4.7,
 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
 'Tas ransel multifungsi dengan kompartemen laptop 15 inch. Waterproof dan ergonomis.'),

('Jam Tangan Digital', 'Aksesoris', 195000, 250000, 30, 210, 4.2,
 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
 'Jam tangan digital sporty dengan fitur stopwatch, alarm, dan tahan air hingga 30 meter.'),

('Celana Jogger Pria', 'Pakaian', 145000, 180000, 25, 175, 4.4,
 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=400&h=400&fit=crop',
 'Celana jogger pria berbahan fleece yang hangat dan nyaman. Cocok untuk olahraga maupun santai.'),

('Headphone Wireless', 'Elektronik', 450000, 600000, 10, 67, 4.6,
 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
 'Headphone wireless dengan teknologi noise cancelling. Baterai tahan hingga 20 jam.'),

('Sandal Slide Karet', 'Sepatu', 65000, 90000, 40, 430, 4.1,
 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=400&h=400&fit=crop',
 'Sandal slide berbahan karet premium yang ringan dan tahan lama. Anti slip dan mudah dibersihkan.'),

('Kemeja Flannel', 'Pakaian', 165000, 220000, 18, 95, 4.5,
 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400&h=400&fit=crop',
 'Kemeja flannel motif kotak-kotak yang stylish. Bahan tebal dan hangat, cocok untuk cuaca dingin.'),

('Topi Baseball Cap', 'Aksesoris', 75000, 100000, 35, 280, 4.0,
 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400&h=400&fit=crop',
 'Topi baseball cap dengan bahan canvas berkualitas. Adjustable strap untuk semua ukuran kepala.'),

('Smartwatch Fitness', 'Elektronik', 850000, 1100000, 8, 42, 4.8,
 'https://images.unsplash.com/photo-1544117519-31a4b719223d?w=400&h=400&fit=crop',
 'Smartwatch dengan fitur monitor detak jantung, GPS, dan notifikasi smartphone. Layar AMOLED.'),

('Dompet Kulit Pria', 'Aksesoris', 120000, 160000, 22, 190, 4.3,
 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=400&h=400&fit=crop',
 'Dompet kulit pria slim design dengan banyak slot kartu. Bahan genuine leather yang awet.'),

('Tas Selempang Mini', 'Tas', 135000, 175000, 28, 145, 4.4,
 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop',
 'Tas selempang mini yang stylish dan fungsional. Muat smartphone, dompet, dan kebutuhan harian.');
