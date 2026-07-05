const router = require('express').Router();
const db = require('../config/db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/orders — user: pesanan milik sendiri | admin: semua pesanan
router.get('/', authMiddleware, async (req, res) => {
  try {
    let sql, params;
    const { status = '', search = '' } = req.query;

    if (req.user.role === 'admin') {
      sql = `SELECT o.*, u.name as buyer_name, u.email as buyer_email
             FROM orders o
             JOIN users u ON o.user_id = u.id
             WHERE 1=1`;
      params = [];
      if (status) { sql += ' AND o.status = ?'; params.push(status); }
      if (search) {
        sql += ' AND (o.id LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      sql += ' ORDER BY o.created_at DESC';
    } else {
      sql = 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC';
      params = [req.user.id];
      if (status) { sql = 'SELECT * FROM orders WHERE user_id = ? AND status = ? ORDER BY created_at DESC'; params.push(status); }
    }

    const [orders] = await db.query(sql, params);

    // Ambil items tiap order
    for (const order of orders) {
      const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
      order.items = items;
    }

    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/orders/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    let sql, params;
    if (req.user.role === 'admin') {
      sql = `SELECT o.*, u.name as buyer_name, u.email as buyer_email
             FROM orders o JOIN users u ON o.user_id = u.id WHERE o.id = ?`;
      params = [req.params.id];
    } else {
      sql = 'SELECT * FROM orders WHERE id = ? AND user_id = ?';
      params = [req.params.id, req.user.id];
    }

    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    rows[0].items = items;
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/orders/:id/status — admin only
router.patch('/:id/status', adminMiddleware, async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
  if (!validStatuses.includes(status))
    return res.status(400).json({ message: 'Status tidak valid. Pilih: ' + validStatuses.join(', ') });

  try {
    const [existing] = await db.query('SELECT id FROM orders WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: `Status diubah ke: ${status}` });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/orders/stats/summary — admin only
router.get('/stats/summary', adminMiddleware, async (req, res) => {
  try {
    const [[{ totalRevenue }]] = await db.query(
      "SELECT COALESCE(SUM(total), 0) AS totalRevenue FROM orders WHERE status != 'Dibatalkan'"
    );
    const [[{ totalOrders }]] = await db.query('SELECT COUNT(*) AS totalOrders FROM orders');
    const [[{ totalUsers }]] = await db.query("SELECT COUNT(*) AS totalUsers FROM users WHERE role = 'user'");
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products');

    const [statusCounts] = await db.query(
      "SELECT status, COUNT(*) as count FROM orders GROUP BY status"
    );

    const [topProducts] = await db.query(
      'SELECT id, name, image, price, sold FROM products ORDER BY sold DESC LIMIT 5'
    );

    res.json({ totalRevenue, totalOrders, totalUsers, totalProducts, statusCounts, topProducts });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
