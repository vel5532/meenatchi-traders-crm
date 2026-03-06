# 🛒 Meenatchi Traders — Customer CRM

A lightweight, mobile-friendly CRM built for small businesses to manage customers and send WhatsApp reminders.

---

## 📁 Folder Structure

```
meenatchi-crm/
├── backend/
│   ├── server.js          ← Main Express server
│   ├── database.js        ← SQLite setup
│   ├── whatsapp.js        ← WhatsApp Cloud API integration
│   ├── package.json
│   ├── .env.example       ← Copy this to .env and fill in
│   └── routes/
│       ├── customers.js   ← CRUD API for customers
│       ├── reminders.js   ← Reminder trigger API
│       └── import.js      ← Excel import API
├── frontend/
│   └── public/
│       └── index.html     ← Complete single-file frontend
├── package.json
└── README.md
```

---

## 🚀 How to Run Locally

### Step 1: Install Node.js
Download from https://nodejs.org (version 18 or higher)

### Step 2: Install dependencies
```bash
cd meenatchi-crm/backend
npm install
```

### Step 3: Configure environment
```bash
# Copy the example env file
cp .env.example .env

# Open .env in a text editor and fill in your WhatsApp credentials
# (see WhatsApp Setup section below for how to get these)
```

### Step 4: Start the server
```bash
npm start
# OR for development with auto-reload:
npm run dev
```

### Step 5: Open the app
Open your browser and go to: **http://localhost:3001**

---

## 📱 WhatsApp Setup (Meta Cloud API — Free)

### Step 1: Create Meta Developer Account
1. Go to https://developers.facebook.com
2. Sign in with your Facebook account
3. Click "Get Started" → verify your account

### Step 2: Create a New App
1. Click "Create App" in the dashboard
2. Select type: **"Business"**
3. Enter name: "Meenatchi CRM"
4. Click "Create App"

### Step 3: Add WhatsApp Product
1. In your app dashboard, find "WhatsApp" in the products list
2. Click "Set Up"

### Step 4: Get Credentials
1. Go to WhatsApp → "Getting Started" in the left menu
2. Note down your **Phone Number ID**
3. Click "Generate Token" to get a permanent **Access Token**

### Step 5: Update .env
```env
WHATSAPP_TOKEN=EAAxxxxxxxxxxxxx      ← Your Access Token
WHATSAPP_PHONE_NUMBER_ID=12345678    ← Your Phone Number ID
WHATSAPP_VERIFY_TOKEN=meenatchi_123  ← Any secret string you choose
BUSINESS_NAME=Meenatchi Traders
```

### Step 6: For Free Tier — Add Test Recipients
In the free/development mode, you must manually add recipient phone numbers in the Meta Developer Console under WhatsApp > Getting Started > "To" section.

### Step 7: Go Live (optional)
To send to any phone number without restrictions:
1. Go to Meta Business Manager
2. Complete Business Verification (takes 1–2 days, free)
3. Your app status changes from "Development" to "Live"

---

## 📥 Import Excel Data

Your Excel file should have these columns:

| Column | Required | Accepted Names |
|--------|----------|----------------|
| Customer Name | ✅ Yes | Customer Name, Name, Customer |
| Phone Number | ✅ Yes | Phone Number, Phone, Mobile, Contact |
| Product Purchased | ✅ Yes | Product Purchased, Product, Item |
| Purchase Date | No | Purchase Date, Date of Purchase |
| Next Reminder Date | No | Next Reminder Date, Reminder Date, Follow Up Date |
| Notes | No | Notes, Remarks, Comments |

**To import:**
1. Click the "📥 Import Excel" tab in the app
2. Drag & drop your Excel file or click to browse
3. Select the correct sheet if the file has multiple sheets
4. Click "Import Customers"

---

## 🔔 Automatic Daily Reminders

The system automatically runs at **9:00 AM every day** and sends WhatsApp messages to customers whose "Next Reminder Date" is today.

**Message template:**
```
Hello [Customer Name], this is a reminder from Meenatchi Traders 
regarding your [Product Purchased]. Please contact us if you need 
a refill or reorder. Thank you! 🙏
```

You can also manually trigger reminders from the "🔔 Reminders" tab.

---

## 🌐 Free Deployment on Railway

### Step 1: Create GitHub Repository
```bash
git init
git add .
git commit -m "Initial commit - Meenatchi CRM"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/meenatchi-crm.git
git push -u origin main
```

### Step 2: Deploy on Railway
1. Go to https://railway.app
2. Sign up with your GitHub account (free)
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your `meenatchi-crm` repository
5. Railway auto-detects Node.js and deploys!

### Step 3: Add Environment Variables
1. In Railway dashboard → click your project
2. Go to "Variables" tab
3. Add all variables from your `.env` file

### Step 4: Your app is live!
Railway gives you a URL like: `https://meenatchi-crm.up.railway.app`

---

## 🔧 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/customers | List all customers |
| GET | /api/customers/:id | Get one customer |
| POST | /api/customers | Add new customer |
| PUT | /api/customers/:id | Update customer |
| DELETE | /api/customers/:id | Delete customer |
| GET | /api/customers/stats/summary | Dashboard stats |
| GET | /api/reminders/today | Today's reminders |
| POST | /api/reminders/send/:id | Send reminder to customer |
| POST | /api/reminders/run-all | Send all today's reminders |
| GET | /api/reminders/logs | Reminder history |
| POST | /api/import | Import Excel file |

---

## 📞 Support
For issues or customisation, check the WhatsApp Setup tab inside the app for step-by-step guidance.
