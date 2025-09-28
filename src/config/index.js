// Configuration settings and feature flags

module.exports = {
  // Feature flags
  features: {
    enableScrapers: true,
    enableAnalysis: true,
    enableAlerts: true,
    enableHistoricalComparison: true
  },
  
  // Scraper settings
  scraper: {
    defaultTimeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
    interval: process.env.SCRAPER_INTERVAL || 'daily',
    userAgent: process.env.USER_AGENT || 'CompetitorWatch/1.0',
    maxRetries: 3,
    retryDelay: 5000
  },
  
  // Analysis settings
  analysis: {
    changeThreshold: 0.05, // 5% change is considered significant
    priceTrackingPrecision: 4, // Decimal places for price tracking
    featureDetectionConfidence: 0.8 // Confidence threshold for feature detection
  },
  
  // Storage settings
  storage: {
    snapshotRetention: 90, // Days to keep historical snapshots
    cacheExpiration: 24 // Hours before cache expires
  }
};
