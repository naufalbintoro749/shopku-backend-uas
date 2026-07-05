const router = require('express').Router();
const db = require('../config/db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/products — semua produk, support ?search=&category=&sort=
router.get('/', async (req, res) => {
  const { search = '', category = '', sort = '' } = req.query;
  try {
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (search) {
      sql += ' AND (name LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }

    const sortMap = {
      'price-asc': 'price ASC',
      'price-desc': 'price DESC',
      'rating': 'rating DESC',
      'sold': 'sold DESC',
    };
    sql += ` ORDER BY ${sortMap[sort] || 'id ASC'}`;

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/products/categories — list kategori unik
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT DISTINCT category FROM products ORDER BY category');
    res.json(rows.map(r => r.category));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/products — admin only
router.post('/', adminMiddleware, async (req, res) => {
  const { name, category, price, originalPrice, stock, sold = 0, rating = 4.0, image, description } = req.body;
  if (!name || !category || !price || !originalPrice || !stock || !image)
    return res.status(400).json({ message: 'Field wajib: name, category, price, originalPrice, stock, image' });

  try {
    const [result] = await db.query(
      'INSERT INTO products (name, category, price, originalPrice, stock, sold, rating, image, description) VALUES (?,?,?,?,?,?,?,?,?)',
      [name, category, price, originalPrice, stock, sold, rating, image, description]
    );
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/products/:id — admin only
router.put('/:id', adminMiddleware, async (req, res) => {
  const { name, category, price, originalPrice, stock, sold, rating, image, description } = req.body;
  try {
    const [existing] = await db.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Produk tidak ditemukan' });

    await db.query(
      `UPDATE products SET
        name = COALESCE(?, name),
        category = COALESCE(?, category),
        price = COALESCE(?, price),
        originalPrice = COALESCE(?, originalPrice),
        stock = COALESCE(?, stock),
        sold = COALESCE(?, sold),
        rating = COALESCE(?, rating),
        image = COALESCE(?, image),
        description = COALESCE(?, description)
       WHERE id = ?`,
      [name, category, price, originalPrice, stock, sold, rating, image, description, req.params.id]
    );
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/products/:id — admin only
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const [existing] = await db.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Produk tidak ditemukan' });

    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ message: 'Produk berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
