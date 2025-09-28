/**
 * Scraper Manager
 * Coordinates and runs multiple competitor scrapers
 */
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const config = require('../../config');
const { createClient } = require('@supabase/supabase-js');

class ScraperManager {
  constructor() {
    this.scrapers = new Map();
    this.isRunning = false;
    this.scheduledJob = null;
    
    // Initialize Supabase client
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_KEY
    );
  }

  /**
   * Register a scraper instance
   */
  register(scraperId, scraperInstance) {
    this.scrapers.set(scraperId, scraperInstance);
    console.log(`Registered scraper: ${scraperId}`);
    return this;
  }

  /**
   * Load all scrapers from the scrapers directory
   */
  loadScrapers() {
    const scrapersDir = path.join(__dirname);
    
    try {
      const files = fs.readdirSync(scrapersDir);
      
      for (const file of files) {
        // Skip non-JS files, base scraper, and this manager file
        if (!file.endsWith('.js') || 
            file === 'baseScraper.js' || 
            file === 'scraperManager.js') {
          continue;
        }
        
        try {
          const ScraperClass = require(path.join(scrapersDir, file));
          const scraperId = file.replace('.js', '');
          
          // Skip if not a class that can be instantiated
          if (typeof ScraperClass !== 'function') continue;
          
          // Create instance and register
          const instance = new ScraperClass();
          this.register(scraperId, instance);
        } catch (error) {
          console.error(`Failed to load scraper ${file}: ${error.message}`);
        }
      }
      
      console.log(`Loaded ${this.scrapers.size} scrapers`);
      return this.scrapers.size;
    } catch (error) {
      console.error(`Failed to load scrapers: ${error.message}`);
      return 0;
    }
  }

  /**
   * Run a specific scraper
   */
  async runScraper(scraperId) {
    const scraper = this.scrapers.get(scraperId);
    if (!scraper) {
      console.error(`Scraper not found: ${scraperId}`);
      return null;
    }
    
    console.log(`Running scraper: ${scraperId}`);
    try {
      const result = await scraper.run();
      
      if (result) {
        // Store result in Supabase
        await this.storeScraperResult(result);
        console.log(`Scraper ${scraperId} completed successfully`);
      } else {
        console.error(`Scraper ${scraperId} failed to return data`);
      }
      
      return result;
    } catch (error) {
      console.error(`Scraper ${scraperId} error: ${error.message}`);
      return null;
    }
  }

  /**
   * Store scraper results in Supabase
   */
  async storeScraperResult(competitor) {
    try {
      // Check if competitor already exists
      const { data: existingCompetitor } = await this.supabase
        .from('competitors')
        .select('*')
        .eq('id', competitor.id)
        .single();
      
      if (existingCompetitor) {
        // Update existing competitor
        const { error } = await this.supabase
          .from('competitors')
          .update({
            name: competitor.name,
            website: competitor.website,
            region: competitor.region,
            last_updated: competitor.lastUpdated,
            trading_conditions: competitor.tradingConditions,
            features: competitor.features
          })
          .eq('id', competitor.id);
        
        if (error) throw error;
        
        // Also store historical snapshot
        await this.storeHistoricalSnapshot(competitor);
        
        console.log(`Updated competitor: ${competitor.name}`);
      } else {
        // Insert new competitor
        const { error } = await this.supabase
          .from('competitors')
          .insert({
            id: competitor.id,
            name: competitor.name,
            website: competitor.website,
            region: competitor.region,
            last_updated: competitor.lastUpdated,
            trading_conditions: competitor.tradingConditions,
            features: competitor.features
          });
        
        if (error) throw error;
        
        // Also store initial historical snapshot
        await this.storeHistoricalSnapshot(competitor);
        
        console.log(`Added new competitor: ${competitor.name}`);
      }
      
      return true;
    } catch (error) {
      console.error(`Failed to store competitor data: ${error.message}`);
      return false;
    }
  }

  /**
   * Store historical snapshot for trend analysis
   */
  async storeHistoricalSnapshot(competitor) {
    try {
      const { error } = await this.supabase
        .from('competitor_snapshots')
        .insert({
          competitor_id: competitor.id,
          snapshot_date: new Date(),
          trading_conditions: competitor.tradingConditions,
          features: competitor.features
        });
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      console.error(`Failed to store historical snapshot: ${error.message}`);
      return false;
    }
  }

  /**
   * Run all registered scrapers
   */
  async runAllScrapers() {
    if (this.isRunning) {
      console.warn('Scraper manager is already running');
      return false;
    }
    
    this.isRunning = true;
    console.log('Starting to run all scrapers');
    
    const results = [];
    const scraperIds = Array.from(this.scrapers.keys());
    
    for (const scraperId of scraperIds) {
      try {
        const result = await this.runScraper(scraperId);
        if (result) {
          results.push(result);
        }
      } catch (error) {
        console.error(`Error running scraper ${scraperId}: ${error.message}`);
      }
    }
    
    this.isRunning = false;
    console.log(`Completed all scrapers. Successful: ${results.length}/${scraperIds.length}`);
    
    return results;
  }

  /**
   * Schedule regular scraping
   */
  scheduleScrapers(cronExpression) {
    // Default to daily at midnight
    const expression = cronExpression || '0 0 * * *';
    
    // Cancel any existing job
    if (this.scheduledJob) {
      this.scheduledJob.stop();
    }
    
    // Schedule new job
    this.scheduledJob = cron.schedule(expression, async () => {
      console.log(`Running scheduled scraping job: ${new Date()}`);
      await this.runAllScrapers();
    });
    
    console.log(`Scheduled scrapers to run with cron: ${expression}`);
    return true;
  }

  /**
   * Start the scraper manager with scheduling
   */
  start() {
    // Load all scrapers
    this.loadScrapers();
    
    // Determine schedule based on config
    let cronExpression;
    switch (config.scraper.interval) {
      case 'hourly':
        cronExpression = '0 * * * *';
        break;
      case 'daily':
        cronExpression = '0 0 * * *';
        break;
      case 'weekly':
        cronExpression = '0 0 * * 0';
        break;
      default:
        cronExpression = '0 0 * * *'; // Default to daily
    }
    
    // Schedule scrapers
    this.scheduleScrapers(cronExpression);
    
    console.log('Scraper manager started');
    return true;
  }

  /**
   * Stop the scraper manager
   */
  stop() {
    if (this.scheduledJob) {
      this.scheduledJob.stop();
      this.scheduledJob = null;
    }
    
    console.log('Scraper manager stopped');
    return true;
  }
}

module.exports = new ScraperManager();
