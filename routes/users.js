const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/users — admin only
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(o.total), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/users/me — user sendiri
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/users/me — update profil sendiri
router.put('/me', authMiddleware, async (req, res) => {
  const { name, password } = req.body;
  try {
    if (password) {
      if (password.length < 6)
        return res.status(400).json({ message: 'Password minimal 6 karakter' });
      const hashed = await bcrypt.hash(password, 10);
      await db.query('UPDATE users SET name = COALESCE(?, name), password = ? WHERE id = ?', [name, hashed, req.user.id]);
    } else {
      await db.query('UPDATE users SET name = COALESCE(?, name) WHERE id = ?', [name, req.user.id]);
    }
    const [rows] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [req.user.id]);
    res.json({ message: 'Profil diperbarui', user: rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/users/:id — admin only
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'User tidak ditemukan' });
    if (rows[0].role === 'admin') return res.status(403).json({ message: 'Tidak bisa hapus akun admin' });

    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
