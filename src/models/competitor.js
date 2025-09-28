/**
 * Competitor data model
 * Defines the structure for storing competitor information
 */

class Competitor {
  constructor({
    id,
    name,
    website,
    region,
    lastUpdated,
    tradingConditions = {},
    features = {}
  }) {
    this.id = id;
    this.name = name;
    this.website = website;
    this.region = region;
    this.lastUpdated = lastUpdated || new Date();
    this.tradingConditions = this.initTradingConditions(tradingConditions);
    this.features = this.initFeatures(features);
  }

  /**
   * Initialize trading conditions with default structure
   */
  initTradingConditions(data = {}) {
    return {
      commissions: data.commissions || {
        stocks: null,
        etfs: null,
        options: null,
        futures: null,
        forex: null,
        crypto: null
      },
      spreads: data.spreads || {
        forex: null,
        indices: null,
        commodities: null,
        crypto: null
      },
      executionSpeed: data.executionSpeed || {
        averageMs: null,
        percentUnder150ms: null
      },
      slippage: data.slippage || {
        positivePercentage: null,
        negativePercentage: null
      },
      leverage: data.leverage || {
        stocks: null,
        forex: null,
        indices: null,
        commodities: null,
        crypto: null
      }
    };
  }

  /**
   * Initialize features with default structure
   */
  initFeatures(data = {}) {
    return {
      investment: {
        fractionalShares: data.investment?.fractionalShares || null,
        autoInvest: data.investment?.autoInvest || null,
        btcEtf: data.investment?.btcEtf || null,
        dividends: data.investment?.dividends || null,
        interestRate: data.investment?.interestRate || null,
        w8ben: data.investment?.w8ben || null,
        preAfterMarket: data.investment?.preAfterMarket || null,
        shorts: data.investment?.shorts || null
      }
    };
  }

  /**
   * Update competitor data
   */
  update(newData) {
    Object.keys(newData).forEach(key => {
      if (key === 'tradingConditions') {
        this.tradingConditions = this.mergeObjects(this.tradingConditions, newData.tradingConditions);
      } else if (key === 'features') {
        this.features = this.mergeObjects(this.features, newData.features);
      } else if (this.hasOwnProperty(key)) {
        this[key] = newData[key];
      }
    });
    
    this.lastUpdated = new Date();
    return this;
  }

  /**
   * Deep merge objects
   */
  mergeObjects(target, source) {
    const output = { ...target };
    
    if (isObject(target) && isObject(source)) {
      Object.keys(source).forEach(key => {
        if (isObject(source[key])) {
          if (!(key in target)) {
            Object.assign(output, { [key]: source[key] });
          } else {
            output[key] = this.mergeObjects(target[key], source[key]);
          }
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    
    return output;
  }
}

// Helper function to check if value is an object
function isObject(item) {
  return (item && typeof item === 'object' && !Array.isArray(item));
}

module.exports = Competitor;
