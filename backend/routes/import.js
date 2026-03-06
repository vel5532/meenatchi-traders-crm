const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const db = require('../database');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.xlsx', '.xls', '.csv'];
    const ext = '.' + file.originalname.split('.').pop().toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only Excel (.xlsx, .xls) and CSV files are allowed'));
  }
});

// POST /api/import - Upload and import Excel file
router.post('/', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const sheetName = req.body.sheet || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    if (!worksheet) {
      return res.status(400).json({
        success: false,
        error: `Sheet "${sheetName}" not found`,
        available_sheets: workbook.SheetNames
      });
    }

    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

    if (rows.length === 0) {
      return res.status(400).json({ success: false, error: 'No data rows found in sheet' });
    }

    // Detect column mapping (flexible - handles different column name formats)
    const COLUMN_MAP = {
      customer_name: ['customer name', 'name', 'customer', 'customername'],
      phone_number: ['phone number', 'phone', 'mobile', 'contact', 'phonenumber', 'mobile number'],
      product_purchased: ['product purchased', 'product', 'item', 'product name', 'productpurchased'],
      purchase_date: ['purchase date', 'purchasedate', 'date of purchase', 'bought date'],
      next_reminder_date: ['next reminder date', 'reminder date', 'reminderdate', 'next reminder', 'follow up date'],
      notes: ['notes', 'note', 'remarks', 'comment', 'comments']
    };

    const headers = Object.keys(rows[0]).map(h => ({ original: h, lower: h.toLowerCase().trim() }));

    function findColumn(fieldKey) {
      const aliases = COLUMN_MAP[fieldKey];
      const match = headers.find(h => aliases.some(alias => h.lower.includes(alias)));
      return match ? match.original : null;
    }

    const colMap = {};
    for (const field of Object.keys(COLUMN_MAP)) {
      colMap[field] = findColumn(field);
    }

    if (!colMap.customer_name || !colMap.phone_number || !colMap.product_purchased) {
      return res.status(400).json({
        success: false,
        error: 'Required columns not found. Need: Customer Name, Phone Number, Product Purchased',
        detected_columns: headers.map(h => h.original),
        hint: 'Make sure your Excel has columns: Customer Name, Phone Number, Product Purchased'
      });
    }

    // Format date helper
    function formatDate(val) {
      if (!val) return null;
      if (val instanceof Date) return val.toISOString().split('T')[0];
      const str = String(val).trim();
      if (!str) return null;
      // Try parsing various formats
      const d = new Date(str);
      if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
      return null;
    }

    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO customers (customer_name, phone_number, product_purchased, purchase_date, next_reminder_date, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((records) => {
      let inserted = 0, skipped = 0;
      for (const row of records) {
        const name = String(row[colMap.customer_name] || '').trim();
        const phone = String(row[colMap.phone_number] || '').trim();
        const product = String(row[colMap.product_purchased] || '').trim();

        if (!name || !phone || !product) { skipped++; continue; }

        const result = insertStmt.run(
          name, phone, product,
          formatDate(colMap.purchase_date ? row[colMap.purchase_date] : null),
          formatDate(colMap.next_reminder_date ? row[colMap.next_reminder_date] : null),
          colMap.notes ? String(row[colMap.notes] || '').trim() : ''
        );
        if (result.changes > 0) inserted++; else skipped++;
      }
      return { inserted, skipped };
    });

    const { inserted, skipped } = insertMany(rows);

    res.json({
      success: true,
      message: `Import complete! ${inserted} customers added, ${skipped} skipped.`,
      inserted,
      skipped,
      total_rows: rows.length
    });

  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/import/sheets - Get sheet names from uploaded file
router.post('/sheets', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    res.json({ success: true, sheets: workbook.SheetNames });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
