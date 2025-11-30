const express = require('express');
const cors = require('cors');
const db = require('../../config/database');

const app = express();

app.use(cors());
app.use(express.json());

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Helper for tests to reset state
app.post('/test/reset', (req, res) => {
  if (process.env.NODE_ENV === 'test') {
    db.reset();
    res.status(200).send('Reset');
  } else {
    res.status(403).send('Forbidden');
  }
});

// Export a factory function or the app directly
module.exports = { app, db };
