const router = require('express').Router();
const db = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// GET /api/wishlist
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.* FROM wishlists w
       JOIN products p ON w.product_id = p.id
       WHERE w.user_id = ?`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/wishlist/:productId — toggle wishlist
router.post('/:productId', authMiddleware, async (req, res) => {
  const productId = req.params.productId;
  try {
    const [product] = await db.query('SELECT id FROM products WHERE id = ?', [productId]);
    if (product.length === 0) return res.status(404).json({ message: 'Produk tidak ditemukan' });

    const [existing] = await db.query(
      'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    if (existing.length > 0) {
      await db.query('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [req.user.id, productId]);
      return res.json({ message: 'Dihapus dari wishlist', wishlisted: false });
    } else {
      await db.query('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)', [req.user.id, productId]);
      return res.json({ message: 'Ditambahkan ke wishlist', wishlisted: true });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
