require('dotenv').config();
const express = require('express');
const walletRoutes = require('./src/routes/walletRoutes');
const operatorRoutes = require('./src/routes/operatorRoutes');
const { initDb } = require('./src/db/database');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// According to the document, seamless wallet API should respond on {{callback_url}}/v1/api/seamless/*
// So we set prefix /v1/api/seamless
app.use('/v1/api/seamless', walletRoutes);

// Mock Operator APIs
app.use('/api/operator', operatorRoutes);

// Simple health check
app.get('/health', (req, res) => {
  res.send('OK');
});

const startServer = async () => {
  try {
    await initDb();
    if (process.env.NODE_ENV !== 'test') {
      app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
      });
    }
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app; // export for testing
