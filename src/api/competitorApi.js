/**
 * Competitor API
 * Provides endpoints for accessing competitor data and analysis
 */
const express = require('express');
const router = express.Router();
const competitorAnalyzer = require('../core/analysis/competitorAnalyzer');
const changeDetector = require('../core/monitoring/changeDetector');
const scraperManager = require('../core/scrapers/scraperManager');

// Get all competitors
router.get('/competitors', async (req, res) => {
  try {
    const competitors = await competitorAnalyzer.getAllCompetitors();
    res.json({ success: true, data: competitors });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get a specific competitor by ID
router.get('/competitors/:id', async (req, res) => {
  try {
    const competitor = await competitorAnalyzer.getCompetitor(req.params.id);
    
    if (!competitor) {
      return res.status(404).json({ success: false, error: 'Competitor not found' });
    }
    
    res.json({ success: true, data: competitor });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get competitor history by ID
router.get('/competitors/:id/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const history = await competitorAnalyzer.getCompetitorHistory(req.params.id, limit);
    res.json({ success: true, data: history });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Run a scraper by ID
router.post('/scrapers/:id/run', async (req, res) => {
  try {
    const result = await scraperManager.runScraper(req.params.id);
    
    if (!result) {
      return res.status(404).json({ success: false, error: 'Scraper failed or not found' });
    }
    
    res.json({ success: true, message: 'Scraper completed successfully', data: result });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Run all scrapers
router.post('/scrapers/run-all', async (req, res) => {
  try {
    // Start scrapers asynchronously
    scraperManager.runAllScrapers().catch(error => {
      console.error('Scraper run error:', error);
    });
    
    res.json({ success: true, message: 'Scrapers started successfully' });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get feature gap analysis for a competitor
router.get('/analysis/feature-gap/:id', async (req, res) => {
  try {
    const analysis = await competitorAnalyzer.generateFeatureGapAnalysis(req.params.id);
    
    if (!analysis) {
      return res.status(404).json({ success: false, error: 'Analysis failed or competitor not found' });
    }
    
    res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get regional comparison analysis
router.get('/analysis/regional-comparison', async (req, res) => {
  try {
    const analysis = await competitorAnalyzer.generateRegionalComparison();
    
    if (!analysis) {
      return res.status(500).json({ success: false, error: 'Analysis failed' });
    }
    
    res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get changes for a competitor
router.get('/changes/:id', async (req, res) => {
  try {
    const changes = await changeDetector.detectChangesForCompetitor(req.params.id);
    
    if (!changes) {
      return res.status(404).json({ success: false, error: 'No changes found or competitor not found' });
    }
    
    res.json({ success: true, data: changes });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all unread alerts
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await changeDetector.getUnreadAlerts();
    res.json({ success: true, data: alerts });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Mark alert as read
router.put('/alerts/:id/read', async (req, res) => {
  try {
    const success = await changeDetector.markAlertAsRead(req.params.id);
    
    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to mark alert as read' });
    }
    
    res.json({ success: true, message: 'Alert marked as read' });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
