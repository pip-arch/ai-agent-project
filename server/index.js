require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const competitorApi = require('../src/api/competitorApi');
const scraperManager = require('../src/core/scrapers/scraperManager');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Routes
app.use('/api', competitorApi);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'CompetitorWatch AI API is running' });
});

// Initialize scraper manager if Supabase is configured
if (supabaseUrl && supabaseKey) {
  console.log('Initializing scraper manager...');
  scraperManager.start();
} else {
  console.warn('Supabase credentials not found. Scraper manager not started.');
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});

module.exports = app;
