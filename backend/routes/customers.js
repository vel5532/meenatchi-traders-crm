const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', async (req, res) => {
  try {
    const { search, reminder_date } = req.query;
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (search) {
      query += ` AND (customer_name LIKE ? OR phone_number LIKE ? OR product_purchased LIKE ?)`;
      const s = `%${search}%`; params.push(s, s, s);
    }
    if (reminder_date) { query += ` AND next_reminder_date = ?`; params.push(reminder_date); }
    query += ` ORDER BY next_reminder_date ASC`;
    const customers = await db.all(query, params);
    res.json({ success: true, data: customers, total: customers.length });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/stats/summary', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0];
    const total    = (await db.get('SELECT COUNT(*) as c FROM customers')).c;
    const todayC   = (await db.get('SELECT COUNT(*) as c FROM customers WHERE next_reminder_date = ?', [today])).c;
    const upcoming = (await db.get('SELECT COUNT(*) as c FROM customers WHERE next_reminder_date > ? AND next_reminder_date <= ?', [today, nextWeek])).c;
    const overdue  = (await db.get('SELECT COUNT(*) as c FROM customers WHERE next_reminder_date < ? AND next_reminder_date IS NOT NULL', [today])).c;
    res.json({ success: true, data: { total, reminders_today: todayC, reminders_upcoming: upcoming, reminders_overdue: overdue } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });
    res.json({ success: true, data: customer });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { customer_name, phone_number, product_purchased, purchase_date, next_reminder_date, notes } = req.body;
    if (!customer_name || !phone_number || !product_purchased)
      return res.status(400).json({ success: false, error: 'Name, phone, and product are required' });
    const result = await db.run(
      `INSERT INTO customers (customer_name, phone_number, product_purchased, purchase_date, next_reminder_date, notes) VALUES (?,?,?,?,?,?)`,
      [customer_name, phone_number, product_purchased, purchase_date||null, next_reminder_date||null, notes||null]
    );
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', [result.lastID]);
    res.status(201).json({ success: true, data: customer, message: 'Customer added successfully' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { customer_name, phone_number, product_purchased, purchase_date, next_reminder_date, notes } = req.body;
    const existing = await db.get('SELECT id FROM customers WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Customer not found' });
    await db.run(
      `UPDATE customers SET customer_name=?, phone_number=?, product_purchased=?, purchase_date=?, next_reminder_date=?, notes=?, reminder_sent=0, updated_at=datetime('now') WHERE id=?`,
      [customer_name, phone_number, product_purchased, purchase_date, next_reminder_date, notes, req.params.id]
    );
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: customer, message: 'Customer updated successfully' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM customers WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
