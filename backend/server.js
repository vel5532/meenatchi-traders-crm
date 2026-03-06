require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');

const db = require('./database');
const customerRoutes = require('./routes/customers');
const reminderRoutes = require('./routes/reminders');
const importRoutes = require('./routes/import');
const { sendDailyReminders } = require('./whatsapp');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend/public')));

// API Routes
app.use('/api/customers', customerRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/import', importRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', business: process.env.BUSINESS_NAME || 'Meenatchi Traders' });
});

// WhatsApp webhook verification
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/index.html'));
});

// ============================================================
// DAILY CRON JOB - Runs every day at 9:00 AM
// ============================================================
cron.schedule('0 9 * * *', async () => {
  console.log('[CRON] Running daily reminder check at', new Date().toISOString());
  await sendDailyReminders();
});

app.listen(PORT, () => {
  console.log(`✅ Meenatchi Traders CRM running on http://localhost:${PORT}`);
  console.log(`📋 API docs: http://localhost:${PORT}/api/health`);
});
