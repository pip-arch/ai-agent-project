/**
 * Example Competitor Scraper
 * Implements scraping logic for a specific trading platform
 */
const BaseScraper = require('./baseScraper');
const Competitor = require('../../models/competitor');

class ExampleCompetitorScraper extends BaseScraper {
  constructor(options = {}) {
    super({
      name: 'Example Trading Platform',
      url: 'https://www.exampletrader.com',
      region: 'global',
      ...options
    });
    
    // Define page selectors for this specific competitor
    this.selectors = {
      commissions: {
        stocks: '.pricing-table .stocks .commission',
        etfs: '.pricing-table .etfs .commission',
        options: '.pricing-table .options .commission',
        forex: '.pricing-table .forex .commission'
      },
      features: {
        fractionalShares: '.features-section .fractional-shares',
        autoInvest: '.features-section .auto-invest',
        dividends: '.features-section .dividends'
      },
      leverages: '.leverage-section .leverage-item'
    };
  }

  /**
   * Extract commission data
   */
  async extractCommissions() {
    const commissions = {};
    
    for (const [type, selector] of Object.entries(this.selectors.commissions)) {
      const text = await this.extractText(selector);
      if (text) {
        // Extract numeric value from text (e.g., '$4.95' -> 4.95)
        const match = text.match(/(\d+(\.\d+)?)/);
        commissions[type] = match ? parseFloat(match[1]) : null;
      } else {
        commissions[type] = null;
      }
    }
    
    return commissions;
  }

  /**
   * Extract feature availability
   */
  async extractFeatures() {
    const features = {
      investment: {}
    };
    
    for (const [feature, selector] of Object.entries(this.selectors.features)) {
      const element = await this.safeSelect(selector);
      if (element) {
        // Check if feature is available by looking for indicators
        const text = await element.textContent();
        const isAvailable = !text.toLowerCase().includes('not available') && 
                           !text.toLowerCase().includes('unavailable') &&
                           !text.toLowerCase().includes('coming soon');
        
        features.investment[feature] = isAvailable;
      } else {
        features.investment[feature] = null;
      }
    }
    
    return features;
  }

  /**
   * Extract leverage options
   */
  async extractLeverages() {
    const leverageElements = await this.page.$$(this.selectors.leverages);
    const leverages = {
      stocks: null,
      forex: null,
      indices: null,
      commodities: null,
      crypto: null
    };
    
    if (leverageElements.length > 0) {
      for (const element of leverageElements) {
        const text = await element.textContent();
        
        // Try to identify asset type and leverage value
        if (text.toLowerCase().includes('stocks') || text.toLowerCase().includes('equities')) {
          const match = text.match(/(\d+):1/);
          if (match) leverages.stocks = parseInt(match[1], 10);
        } else if (text.toLowerCase().includes('forex') || text.toLowerCase().includes('currencies')) {
          const match = text.match(/(\d+):1/);
          if (match) leverages.forex = parseInt(match[1], 10);
        } else if (text.toLowerCase().includes('crypto') || text.toLowerCase().includes('bitcoin')) {
          const match = text.match(/(\d+):1/);
          if (match) leverages.crypto = parseInt(match[1], 10);
        } else if (text.toLowerCase().includes('indices') || text.toLowerCase().includes('index')) {
          const match = text.match(/(\d+):1/);
          if (match) leverages.indices = parseInt(match[1], 10);
        } else if (text.toLowerCase().includes('commodities') || text.toLowerCase().includes('commodity')) {
          const match = text.match(/(\d+):1/);
          if (match) leverages.commodities = parseInt(match[1], 10);
        }
      }
    }
    
    return leverages;
  }

  /**
   * Extract trading conditions
   */
  async extractTradingConditions() {
    const tradingConditions = {};
    
    // Extract commissions
    tradingConditions.commissions = await this.extractCommissions();
    
    // Extract leverages
    tradingConditions.leverage = await this.extractLeverages();
    
    // For demonstration, we're hardcoding some values that would be difficult to scrape
    tradingConditions.executionSpeed = {
      averageMs: 135,
      percentUnder150ms: 92
    };
    
    tradingConditions.slippage = {
      positivePercentage: 78,
      negativePercentage: 22
    };
    
    // Extract spreads (for demonstration, using hardcoded values)
    tradingConditions.spreads = {
      forex: 1.2,
      indices: 0.8,
      commodities: 1.5,
      crypto: 2.5
    };
    
    return tradingConditions;
  }

  /**
   * Main scrape method implementation
   */
  async scrape() {
    try {
      // Navigate to main page
      const navigated = await this.navigateTo(this.url);
      if (!navigated) {
        throw new Error(`Failed to navigate to ${this.url}`);
      }
      
      // Take screenshot for verification/debugging
      await this.takeScreenshot('./data/snapshots/example-competitor.png');
      
      // Extract trading conditions
      const tradingConditions = await this.extractTradingConditions();
      
      // Extract features
      const features = await this.extractFeatures();
      
      // Create competitor object
      const competitor = new Competitor({
        id: 'example-competitor',
        name: this.name,
        website: this.url,
        region: this.region,
        lastUpdated: new Date(),
        tradingConditions,
        features
      });
      
      return competitor;
    } catch (error) {
      console.error(`Scraping error: ${error.message}`);
      return null;
    }
  }
}

module.exports = ExampleCompetitorScraper;
