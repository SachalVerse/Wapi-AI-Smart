# 🤖 Wapi AI Bot Server — Free WhatsApp AI Automation Backend Template

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-v18+-green.svg" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4.x-lightgrey.svg" alt="Express" />
  <img src="https://img.shields.io/badge/Client_App-Wapi_Ai_smart_reply-brightgreen.svg" alt="Android App" />
  <img src="https://img.shields.io/badge/Groq-Llama_3.3_70B-orange.svg" alt="Groq" />
  <img src="https://img.shields.io/badge/PostgreSQL-NeonDB-blue.svg" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Zero_Meta_Cost-100%25_Free-success.svg" alt="Cost" />
  <img src="https://img.shields.io/badge/Deployment-Vercel-black.svg" alt="Vercel" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

A customizable, open-source **WhatsApp AI Sales & Customer Support Server Template** designed to work alongside the **Wapi Ai smart reply** Android App. 

> 💡 **Why this exists**: The official Meta / WhatsApp Cloud API is expensive — charging per-conversation fees and monthly subscriptions that hurt small businesses. **Wapi Ai smart reply** turns your regular Android phone into a **100% Free WhatsApp Automation Gateway**, and this **`bot-server`** provides the customizable AI brains!

---

## 📑 Table of Contents

- [Why Wapi AI? (Zero Meta API Cost)](#-why-wapi-ai-zero-meta-api-cost)
- [How It Works](#-how-it-works)
- [How to Customize This Template](#-how-to-customize-this-template-for-your-business)
- [Quick Start Guide](#-quick-start-guide)
  - [Option A: 1-Click Deploy to Vercel](#option-a-1-click-deploy-to-vercel-recommended)
  - [Option B: Run Locally / On VPS](#option-b-run-locally--on-vps)
- [Environment Variables (.env)](#-environment-variables-env)
- [API Endpoints Reference](#-api-endpoints-reference)
  - [`POST /api/chat`](#1-post-apichat-primary-for-android-app)
  - [`POST /api/bot`](#2-post-apibot)
  - [`POST /api/voice`](#3-post-apivoice)
  - [`GET /api/products`](#4-get-apiproducts)
  - [`POST /api/products/upload`](#5-post-apiproductsupload)
  - [`PUT /api/products/:id`](#6-put-apiproductsid)
  - [`DELETE /api/products/:id`](#7-delete-apiproductsid)
  - [`GET /health`](#8-get-health)
- [Connecting the Android App (Wapi Ai smart reply)](#-connecting-the-android-app-wapi-ai-smart-reply)
- [License](#-license)

---

## 💰 Why Wapi AI? (Zero Meta API Cost)

| Feature | Official Meta Cloud API | Wapi AI (`Wapi Ai smart reply` + `bot-server`) |
| :--- | :---: | :---: |
| **Conversation Cost** | ❌ Paid (Per conversation token fees) | ✅ **100% Free (Uses your regular WhatsApp)** |
| **Business Verification** | ❌ Complex Meta business verification | ✅ **No verification needed** |
| **24-Hour Messaging Window** | ❌ Strict 24h template restrictions | ✅ **Unlimited messaging anytime** |
| **Backend Customization** | ❌ Vendor locked | ✅ **100% Open-Source Node.js Template** |
| **Setup Time** | ❌ Days / Weeks | ✅ **5 Minutes** |

---

## 🔄 How It Works

```mermaid
flowchart LR
    A[Customer on WhatsApp] -->|Sends Message / Voice Note| B(Android Phone with Wapi Ai smart reply)
    B -->|Forwards to Your Bot Server| C(Your Deployed bot-server)
    C -->|Queries AI / Catalog| D[Groq AI / Custom Logic]
    C -->|Returns AI Answer| B
    B -->|Automatically Types & Sends Native WhatsApp Reply| A
```

1. A customer sends a message or voice note to your WhatsApp number.
2. The **`Wapi Ai smart reply`** Android app intercepts the notification (even when the screen is locked/sleeping).
3. The app forwards the text to your **`bot-server`** backend.
4. **`bot-server`** processes the message using your custom prompt, product catalog, or Groq AI.
5. The Android app receives the response and sends the reply directly back to the customer on WhatsApp!

---

## 🛠️ How to Customize This Template for Your Business

This repository is a starter template. You can easily adapt it for your exact business use case:

1. **Change the AI System Prompt** (`server.js` ➔ `SYSTEM_PROMPT`):
   ```javascript
   const SYSTEM_PROMPT = 
     "You are a sales assistant for [Your Store Name]. " +
     "Help customers choose items, share pricing, and answer questions politely.";
   ```
2. **Add Custom Business Rules / FAQs** (`server.js` ➔ `generateChatbotReply`):
   Add custom keyword triggers, automated order flows, booking links, or contact details.
3. **Connect Your Database**:
   Set `DATABASE_URL` to connect any PostgreSQL database (Neon DB, Supabase) for live inventory management.

---

## 🚀 Quick Start Guide

### Option A: 1-Click Deploy to Vercel (Recommended)

1. Fork or push this repository to GitHub.
2. Go to [Vercel](https://vercel.com/new) and click **Import**.
3. Add your environment variables:
   - `GROQ_API_KEY`: Your free Groq API key from [console.groq.com](https://console.groq.com/keys).
   - `GROQ_MODEL`: `openai/gpt-oss-20b` (or `llama-3.3-70b-versatile`).
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g. `https://your-bot-server.vercel.app`).

---

### Option B: Run Locally / On VPS

1. **Clone repository**:
   ```bash
   git clone https://github.com/SachalVerse/Wapi-AI-Smart.git
   cd Wapi-AI-Smart
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Create `.env` file**:
   ```bash
   cp .env.example .env
   ```

4. **Start the server**:
   ```bash
   npm start
   ```
   Server runs on `http://localhost:3000`.

---

## ⚙️ Environment Variables (`.env`)

| Variable | Required | Description | Default |
| :--- | :---: | :--- | :--- |
| `PORT` | Optional | Port for the HTTP server | `3000` |
| `GROQ_API_KEY` | Optional | Free Groq API Key ([console.groq.com](https://console.groq.com/keys)) | Built-in smart rules engine |
| `GROQ_MODEL` | Optional | Groq model (`openai/gpt-oss-20b`, `llama-3.3-70b-versatile`, etc.) | `openai/gpt-oss-20b` |
| `DATABASE_URL` | Optional | PostgreSQL connection string (NeonDB / Supabase) | In-memory catalog fallback |

---

## 📡 API Endpoints Reference

### 1. `POST /api/chat` (Primary for Android App)
Receives messages from **Wapi Ai smart reply** and returns instant AI answers.

- **URL**: `/api/chat`
- **Method**: `POST`
- **Request Body**:
  ```json
  {
    "sessionId": "+923001234567",
    "text": "What are your services and prices?",
    "source": "whatsapp"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "reply": "Hello! We offer premium design & development packages starting from $99. Which service would you like to explore?"
  }
  ```

---

### 2. `POST /api/bot`
Alternative endpoint for web chatbots or custom webhook integrations.

---

### 3. `POST /api/voice`
Handles voice note queries forwarded by the Android app.

---

### 4. `GET /api/products`
Lists store products and inventory.

---

### 5. `POST /api/products/upload`
Adds new products to your catalog.

---

### 6. `PUT /api/products/:id` & `DELETE /api/products/:id`
Updates or removes products.

---

### 7. `GET /health`
Diagnostics endpoint to check if the server is healthy.

---

## 📱 Connecting the Android App (**Wapi Ai smart reply**)

1. Download the **`Wapi Ai smart reply`** Android APK (`app-debug.apk`) from the **Releases** tab of the main repository.
2. Install and launch **Wapi Ai smart reply** on your Android device.
3. Tap the side menu (☰) ➔ **Backend Integration**.
4. Paste your server URL (e.g. `https://your-bot-server.vercel.app` or `http://192.168.x.x:3000`).
5. Tap **Save & Test Connection** ➔ You will see `✓ Connection successful`.
6. Enable **Notification Access** and **Disable Battery Optimization** on the dashboard.
7. Your WhatsApp is now an autonomous 24/7 AI customer service agent!

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
