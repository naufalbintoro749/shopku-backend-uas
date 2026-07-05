const router = require('express').Router();
const db = require('../config/db');
const { authMiddleware } = require('../middleware/auth');
require('dotenv').config();

// Buat pesan WhatsApp untuk notifikasi ke owner
const buildWAMessage = (order, items) => {
  const itemList = items.map(i => `  - ${i.name} x${i.qty} = Rp ${(i.price * i.qty).toLocaleString('id-ID')}`).join('\n');
  return encodeURIComponent(
    `🛒 *PESANAN BARU MASUK!*\n\n` +
    `📋 ID: ${order.id}\n` +
    `👤 Pembeli: ${order.shipping_name}\n` +
    `📞 HP: ${order.shipping_phone}\n` +
    `📍 Alamat: ${order.shipping_address}\n` +
    `💳 Pembayaran: ${order.payment}\n\n` +
    `📦 *Item:*\n${itemList}\n\n` +
    `💰 *Total: Rp ${order.total.toLocaleString('id-ID')}*\n\n` +
    `Harap segera diproses. Terima kasih!`
  );
};

// POST /api/checkout
router.post('/', authMiddleware, async (req, res) => {
  const { items, shipping, payment } = req.body;

  // Validasi input
  if (!items || !Array.isArray(items) || items.length === 0)
    return res.status(400).json({ message: 'Items tidak boleh kosong' });
  if (!shipping?.name || !shipping?.address || !shipping?.phone)
    return res.status(400).json({ message: 'Data pengiriman (name, address, phone) wajib diisi' });
  if (!payment)
    return res.status(400).json({ message: 'Metode pembayaran wajib dipilih' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Cek stok & hitung total
    let total = 0;
    for (const item of items) {
      const [[product]] = await conn.query('SELECT * FROM products WHERE id = ?', [item.id]);
      if (!product) throw new Error(`Produk ID ${item.id} tidak ditemukan`);
      if (product.stock < item.qty) throw new Error(`Stok ${product.name} tidak cukup (tersisa ${product.stock})`);
      total += product.price * item.qty;
    }

    // Buat order ID (TRX-format)
    const orderId = 'TRX-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    // Insert order
    await conn.query(
      `INSERT INTO orders (id, user_id, total, shipping_name, shipping_address, shipping_phone, payment, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Diproses')`,
      [orderId, req.user.id, total, shipping.name, shipping.address, shipping.phone, payment]
    );

    // Insert order_items & update stok & sold
    for (const item of items) {
      const [[product]] = await conn.query('SELECT * FROM products WHERE id = ?', [item.id]);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, name, price, image, qty) VALUES (?,?,?,?,?,?)',
        [orderId, item.id, product.name, product.price, product.image, item.qty]
      );
      await conn.query(
        'UPDATE products SET stock = stock - ?, sold = sold + ? WHERE id = ?',
        [item.qty, item.qty, item.id]
      );
    }

    await conn.commit();

    // Kirim notifikasi WA ke owner (generate link wa.me)
    const orderData = {
      id: orderId, total,
      shipping_name: shipping.name,
      shipping_address: shipping.address,
      shipping_phone: shipping.phone,
      payment
    };
    const [orderItems] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    const waMessage = buildWAMessage(orderData, orderItems);
    const waNumber = process.env.OWNER_WA_NUMBER || '6281234567890';
    const waLink = `https://wa.me/${waNumber}?text=${waMessage}`;

    res.status(201).json({
      message: 'Pesanan berhasil dibuat',
      orderId,
      total,
      status: 'Diproses',
      waNotifLink: waLink   // Frontend bisa buka link ini untuk kirim WA ke owner
    });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
