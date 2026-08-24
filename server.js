require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const isVercel = Boolean(process.env.VERCEL);

let dbUrl = process.env.DATABASE_URL || '';
if (dbUrl) {
  dbUrl = dbUrl.replace(/[?&]sslmode=[^&]*/gi, '');
  const sep = dbUrl.includes('?') ? '&' : '?';
  dbUrl += `${sep}uselibpqcompat=true&sslmode=require`;
}

let pool = null;
let dbReady = false;
let dbInitError = null;
let dbStatus = dbUrl ? 'initializing' : 'disabled';

if (dbUrl) {
  pool = new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000
  });

  pool.on('error', (err) => {
    console.error('Unexpected database client error:', err.message);
  });
} else {
  console.warn('DATABASE_URL is not configured. Database-backed features will run in fallback mode.');
}

function createSafePool(basePool) {
  return {
    async query(text, params) {
      if (!basePool) {
        return { rows: [], rowCount: 0 };
      }

      if (!dbReady) {
        const statement = String(text).trim().toLowerCase();
        if (statement.startsWith('select')) {
          return { rows: [], rowCount: 0 };
        }
      }

      try {
        return await basePool.query(text, params);
      } catch (error) {
        console.warn('Database query failed, continuing in fallback mode:', error.message);
        return { rows: [], rowCount: 0 };
      }
    },
    async connect() {
      if (!basePool) {
        return null;
      }
      return basePool.connect();
    }
  };
}

const uploadsDir = process.env.VERCEL ? '/tmp/uploads' : 'uploads';
const upload = multer({ dest: uploadsDir });
const appState = {
  products: [],
  nextProductId: 1,
};

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

app.use((req, res, next) => {
  req.pool = createSafePool(pool);
  req.dbReady = dbReady;
  req.dbStatus = dbStatus;
  next();
});

app.get('/health', (req, res) => {
  res.json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbStatus,
    error: dbInitError ? dbInitError.message : null
  });
});

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'Bot server is running successfully!'
  });
});

// ── Session memory per contact (sessionId) ──────────────────────────────────
const sessionMemory = new Map();

const SYSTEM_PROMPT =
  "You are an AI Customer Care & Sales Assistant for WhatsApp. " +
  "Be polite, helpful, and keep answers concise and natural suitable for mobile messaging (1 to 2 sentences max). " +
  "No markdown formatting or complex symbols.";

/**
 * Intelligent chatbot AI generator with LLM API support + smart conversational fallback
 */
async function generateChatbotReply(sessionId, userText) {
  if (!sessionMemory.has(sessionId)) {
    sessionMemory.set(sessionId, [{ role: 'system', content: SYSTEM_PROMPT }]);
  }

  const history = sessionMemory.get(sessionId);
  history.push({ role: 'user', content: userText });

  // Bound memory history to last 10-12 messages
  if (history.length > 12) {
    sessionMemory.set(sessionId, [history[0], ...history.slice(-10)]);
  }

  const groqApiKey = process.env.GROQ_API_KEY;
  if (groqApiKey) {
    const configuredModel = process.env.GROQ_MODEL ? [process.env.GROQ_MODEL.trim()] : [];
    const groqModels = [
      ...configuredModel,
      'openai/gpt-oss-20b',
      'openai/gpt-oss-120b',
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant'
    ];
    // Remove duplicate model entries if user specified one that's already in the list
    const uniqueModels = [...new Set(groqModels)];

    for (const model of uniqueModels) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqApiKey}`
          },
          body: JSON.stringify({
            model,
            messages: history,
            max_tokens: 250,
            temperature: 0.7
          })
        });

        if (response.ok) {
          const data = await response.json();
          const aiReply = data.choices[0].message.content.trim();
          history.push({ role: 'assistant', content: aiReply });
          return aiReply;
        } else {
          const errText = await response.text();
          console.warn(`Groq model ${model} error:`, response.status, errText);
        }
      } catch (err) {
        console.warn(`Groq request failed for ${model}:`, err.message);
      }
    }
  }

  // ── Smart Conversational Rules Engine (Fallback when no LLM API key set) ──
  const textLower = userText.toLowerCase().trim();
  let fallbackReply = "";

  if (/^(hi|hello|hey|salam|assalam|aao|hy|greetings)/i.test(textLower)) {
    fallbackReply = "Hello! 👋 Welcome to our support. How can I help you today?";
  } else if (textLower.includes("price") || textLower.includes("cost") || textLower.includes("kitni") || textLower.includes("rate")) {
    fallbackReply = "Our products start at competitive rates! Which item or service are you looking for?";
  } else if (textLower.includes("buy") || textLower.includes("order") || textLower.includes("purchase") || textLower.includes("khareedna")) {
    fallbackReply = "Great! Please let me know which product you want to order, and I'll assist you right away.";
  } else if (textLower.includes("location") || textLower.includes("address") || textLower.includes("where") || textLower.includes("kahan")) {
    fallbackReply = "We operate online with nationwide shipping! You can place orders directly in this chat.";
  } else if (textLower.includes("contact") || textLower.includes("call") || textLower.includes("human") || textLower.includes("agent")) {
    fallbackReply = "Our customer care team is online. Feel free to type your question here and I'll guide you!";
  } else if (textLower.includes("thanks") || textLower.includes("thank you") || textLower.includes("shukriya")) {
    fallbackReply = "You're very welcome! Let me know if you need any further help.";
  } else {
    fallbackReply = `Thank you for your message! Regarding "${userText}", I am here to assist you. What specific details do you need?`;
  }

  history.push({ role: 'assistant', content: fallbackReply });
  return fallbackReply;
}

app.post('/api/bot', async (req, res) => {
  const userMessage = req.body.message || req.body.text;
  const sessionId = req.body.sessionId || 'web_user';
  if (!userMessage) {
    return res.status(400).json({ success: false, error: 'message is required' });
  }

  try {
    const reply = await generateChatbotReply(sessionId, userMessage);
    res.json({ success: true, response: reply, reply });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/chat', async (req, res) => {
  const { text, sessionId } = req.body;
  if (!text || !sessionId) {
    return res.status(400).json({ error: 'sessionId and text are required' });
  }

  // Connection ping test from app
  if (sessionId === 'test_ping' || String(text).toLowerCase().trim() === 'ping') {
    return res.json({ reply: '✓ Connection successful' });
  }

  try {
    const reply = await generateChatbotReply(sessionId, text);
    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ reply: 'Sorry, an error occurred while processing your message.' });
  }
});

app.post('/api/voice', upload.single('audio'), async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId || !req.file) {
    return res.status(400).json({ error: 'sessionId and audio file are required' });
  }

  const transcribedText = 'Customer sent a voice note.';
  const reply = await generateChatbotReply(sessionId, transcribedText);

  if (req.file && fs.existsSync(req.file.path)) {
    fs.unlink(req.file.path, () => {});
  }

  res.json({ transcribedText, reply, audioUrl: null });
});

app.get('/api/products', (req, res) => {
  res.json(appState.products);
});

app.post('/api/products/upload', (req, res) => {
  const { name, price, category, images } = req.body;
  if (!name || price == null || !Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ error: 'Provide a name, valid price, and at least one image.' });
  }

  const product = {
    id: appState.nextProductId++,
    name: String(name).trim(),
    description: `Uploaded ${images.length} image(s)`,
    price: Number(price),
    category: String(category || 'Uncategorized').trim(),
    tags: [],
    image_url: images[0],
    created_at: new Date().toISOString(),
  };
  appState.products.unshift(product);
  res.status(201).json({ message: 'Product added successfully', product });
});

app.put('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = appState.products.find((item) => item.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { name, price, category, description, tags, imageUrl } = req.body;
  if (name) product.name = String(name).trim();
  if (price != null) product.price = Number(price);
  if (category != null) product.category = String(category).trim();
  if (description != null) product.description = String(description).trim();
  if (Array.isArray(tags)) product.tags = tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim());
  if (imageUrl) product.image_url = String(imageUrl).trim();

  res.json({ message: 'Product updated successfully', product });
});

app.delete('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = appState.products.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const [deleted] = appState.products.splice(index, 1);
  res.json({ message: 'Product deleted successfully', product: deleted });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!', details: err.message });
});

async function initializeDatabase() {
  if (!pool) {
    dbStatus = 'disabled';
    return;
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2),
        category VARCHAR(100),
        tags TEXT[],
        image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        session_id VARCHAR(255) PRIMARY KEY,
        source VARCHAR(50) DEFAULT 'web',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        session_id VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        content TEXT NOT NULL,
        audio_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        session_id VARCHAR(255),
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
        customer_email VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending_email',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        confirmed_at TIMESTAMP
      );
    `);

    await pool.query('CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_orders_session_id ON orders(session_id);');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_conversations_session_id ON conversations(session_id);');

    dbReady = true;
    dbStatus = 'ready';
    console.log('Database initialized successfully.');
  } catch (error) {
    dbInitError = error;
    dbStatus = 'unavailable';
    console.error('DB init error:', error.message);
  }
}

initializeDatabase().catch((error) => {
  console.error('Database bootstrap failed:', error.message);
});

if (require.main === module || !isVercel) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
