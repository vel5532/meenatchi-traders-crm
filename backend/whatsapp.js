const axios = require('axios');
const db = require('./database');

const BUSINESS_NAME = process.env.BUSINESS_NAME || 'Meenatchi Traders';

function buildReminderMessage(customer) {
  return `Hello ${customer.customer_name}, this is a reminder from ${BUSINESS_NAME} regarding your ${customer.product_purchased}. Please contact us if you need a refill or reorder. Thank you!`;
}

async function sendWhatsAppMessage(phoneNumber, message) {
  const WA_TOKEN = process.env.WHATSAPP_TOKEN;
  const WA_PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!WA_TOKEN || !WA_PHONE_ID) {
    console.warn('[WhatsApp] Not configured - add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to .env');
    return { success: false, error: 'WhatsApp API not configured yet. See the WhatsApp Setup tab in the app.' };
  }
  let phone = phoneNumber.replace(/[\s\-\(\)]/g, '');
  if (phone.startsWith('0')) phone = '91' + phone.slice(1);
  else if (phone.length === 10) phone = '91' + phone;
  phone = phone.replace('+', '');
  try {
    const response = await axios.post(
      `https://graph.facebook.com/v18.0/${WA_PHONE_ID}/messages`,
      { messaging_product: 'whatsapp', to: phone, type: 'text', text: { body: message } },
      { headers: { 'Authorization': `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' } }
    );
    return { success: true, messageId: response.data?.messages?.[0]?.id };
  } catch (err) {
    return { success: false, error: err.response?.data?.error?.message || err.message };
  }
}

async function sendDailyReminders() {
  const today = new Date().toISOString().split('T')[0];
  const customers = await db.all(`SELECT * FROM customers WHERE next_reminder_date = ? ORDER BY customer_name ASC`, [today]);
  let sent = 0, failed = 0;
  for (const customer of customers) {
    const message = buildReminderMessage(customer);
    const result = await sendWhatsAppMessage(customer.phone_number, message);
    await db.run(`INSERT INTO reminder_logs (customer_id, message_sent, status) VALUES (?,?,?)`,
      [customer.id, message, result.success ? 'sent' : 'failed']);
    if (result.success) { await db.run(`UPDATE customers SET reminder_sent=1 WHERE id=?`, [customer.id]); sent++; }
    else failed++;
    await new Promise(r => setTimeout(r, 500));
  }
  return { total: customers.length, sent, failed };
}

module.exports = { sendWhatsAppMessage, sendDailyReminders, buildReminderMessage };
