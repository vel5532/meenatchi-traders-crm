const express = require('express');
const router = express.Router();
const db = require('../database');
const { sendWhatsAppMessage } = require('../whatsapp');

function buildMessage(customer) {
  const businessName = process.env.BUSINESS_NAME || 'Meenatchi Traders';
  return `Hello ${customer.customer_name}, this is a reminder from ${businessName} regarding your ${customer.product_purchased}. Please contact us if you need a refill or reorder. Thank you!`;
}

router.get('/logs', async (req, res) => {
  try {
    const logs = await db.all(`
      SELECT rl.*, c.customer_name, c.phone_number, c.product_purchased
      FROM reminder_logs rl LEFT JOIN customers c ON rl.customer_id = c.id
      ORDER BY rl.sent_at DESC LIMIT 100`);
    res.json({ success: true, data: logs });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/today', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const customers = await db.all(`SELECT * FROM customers WHERE next_reminder_date = ? ORDER BY customer_name ASC`, [today]);
    res.json({ success: true, data: customers, count: customers.length });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/send/:customerId', async (req, res) => {
  try {
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', [req.params.customerId]);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });
    const message = buildMessage(customer);
    const result = await sendWhatsAppMessage(customer.phone_number, message);
    await db.run(`INSERT INTO reminder_logs (customer_id, message_sent, status) VALUES (?,?,?)`,
      [customer.id, message, result.success ? 'sent' : 'failed']);
    if (result.success) await db.run(`UPDATE customers SET reminder_sent=1, updated_at=datetime('now') WHERE id=?`, [customer.id]);
    res.json({ success: result.success, message: result.success ? 'Reminder sent!' : result.error, preview: message });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/run-all', async (req, res) => {
  try {
    const { sendDailyReminders } = require('../whatsapp');
    const result = await sendDailyReminders();
    res.json({ success: true, ...result });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
