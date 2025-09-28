/**
 * Base Scraper Class
 * Provides common functionality for all competitor scrapers
 */
const { chromium } = require('playwright');
const config = require('../../config');

class BaseScraper {
  constructor(options = {}) {
    this.name = options.name || 'Unknown Competitor';
    this.url = options.url || '';
    this.region = options.region || 'global';
    this.timeout = options.timeout || config.scraper.defaultTimeout;
    this.userAgent = options.userAgent || config.scraper.userAgent;
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  /**
   * Initialize browser and page
   */
  async initialize() {
    try {
      this.browser = await chromium.launch();
      this.context = await this.browser.newContext({
        userAgent: this.userAgent,
        viewport: { width: 1920, height: 1080 },
        timeout: this.timeout
      });
      this.page = await this.context.newPage();
      return true;
    } catch (error) {
      console.error(`Failed to initialize browser: ${error.message}`);
      await this.cleanup();
      return false;
    }
  }

  /**
   * Close browser and release resources
   */
  async cleanup() {
    try {
      if (this.page) await this.page.close();
      if (this.context) await this.context.close();
      if (this.browser) await this.browser.close();
      
      this.page = null;
      this.context = null;
      this.browser = null;
    } catch (error) {
      console.error(`Error during cleanup: ${error.message}`);
    }
  }

  /**
   * Navigate to URL with retry logic
   */
  async navigateTo(url) {
    const maxRetries = config.scraper.maxRetries;
    let retries = 0;
    
    while (retries < maxRetries) {
      try {
        await this.page.goto(url, { 
          waitUntil: 'networkidle',
          timeout: this.timeout 
        });
        return true;
      } catch (error) {
        retries++;
        console.warn(`Navigation failed (${retries}/${maxRetries}): ${error.message}`);
        
        if (retries >= maxRetries) {
          console.error(`Failed to navigate to ${url} after ${maxRetries} attempts`);
          return false;
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, config.scraper.retryDelay));
      }
    }
    return false;
  }

  /**
   * Safe query selector with timeout
   */
  async safeSelect(selector, timeout = 5000) {
    try {
      await this.page.waitForSelector(selector, { timeout });
      return await this.page.$(selector);
    } catch (error) {
      return null;
    }
  }

  /**
   * Extract text content from an element
   */
  async extractText(selector) {
    const element = await this.safeSelect(selector);
    if (!element) return null;
    
    try {
      return await element.textContent();
    } catch (error) {
      return null;
    }
  }

  /**
   * Extract data from a table
   */
  async extractTable(tableSelector, rowSelector, cellSelector) {
    const table = await this.safeSelect(tableSelector);
    if (!table) return [];
    
    try {
      return await this.page.evaluate(
        (rowSel, cellSel) => {
          const rows = document.querySelectorAll(rowSel);
          return Array.from(rows).map(row => {
            const cells = row.querySelectorAll(cellSel);
            return Array.from(cells).map(cell => cell.textContent.trim());
          });
        },
        rowSelector,
        cellSelector
      );
    } catch (error) {
      console.error(`Failed to extract table: ${error.message}`);
      return [];
    }
  }

  /**
   * Take screenshot
   */
  async takeScreenshot(path) {
    try {
      await this.page.screenshot({ path, fullPage: true });
      return true;
    } catch (error) {
      console.error(`Failed to take screenshot: ${error.message}`);
      return false;
    }
  }

  /**
   * Abstract method to be implemented by specific scrapers
   */
  async scrape() {
    throw new Error('Method scrape() must be implemented by subclass');
  }

  /**
   * Run the scraper
   */
  async run() {
    let result = null;
    
    try {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize browser');
      }
      
      result = await this.scrape();
    } catch (error) {
      console.error(`Scraper error: ${error.message}`);
    } finally {
      await this.cleanup();
    }
    
    return result;
  }
}

module.exports = BaseScraper;
