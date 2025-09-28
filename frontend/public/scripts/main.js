/**
 * CompetitorWatch AI Dashboard Scripts
 * Main JavaScript file for the dashboard functionality
 */

// Constants
const API_BASE_URL = '/api';
let selectedCompetitorId = null;
let competitorData = {};
let alertsData = [];

// DOM Elements
const competitorList = document.getElementById('competitor-list');
const alertsList = document.getElementById('alerts-list');
const alertsCount = document.getElementById('alerts-count');
const alertBadge = document.getElementById('alert-badge');
const competitorTitle = document.getElementById('competitor-title');
const competitorDataEl = document.getElementById('competitor-data');
const tradingConditionsEl = document.getElementById('trading-conditions');
const featuresEl = document.getElementById('features');
const refreshButton = document.getElementById('refresh-data');
const runScrapersButton = document.getElementById('run-scrapers');

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
  // Load initial data
  loadCompetitors();
  loadAlerts();
  
  // Set up event listeners
  refreshButton.addEventListener('click', () => {
    const scraperModal = new bootstrap.Modal(document.getElementById('scraper-modal'));
    scraperModal.show();
  });
  
  runScrapersButton.addEventListener('click', async () => {
    await runAllScrapers();
    const scraperModal = bootstrap.Modal.getInstance(document.getElementById('scraper-modal'));
    scraperModal.hide();
  });
  
  // Refresh data every 5 minutes
  setInterval(() => {
    loadCompetitors();
    loadAlerts();
  }, 5 * 60 * 1000);
});

/**
 * Load all competitors
 */
async function loadCompetitors() {
  try {
    const response = await fetch(`${API_BASE_URL}/competitors`);
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load competitors');
    }
    
    competitorData = data.data.reduce((acc, competitor) => {
      acc[competitor.id] = competitor;
      return acc;
    }, {});
    
    renderCompetitorList(data.data);
    
    // If a competitor was selected, reload its details
    if (selectedCompetitorId && competitorData[selectedCompetitorId]) {
      loadCompetitorDetails(selectedCompetitorId);
    }
  } catch (error) {
    console.error('Error loading competitors:', error);
    competitorList.innerHTML = `
      <div class="alert alert-danger">
        <i class="bi bi-exclamation-triangle me-2"></i>
        Failed to load competitors: ${error.message}
      </div>
    `;
  }
}

/**
 * Render competitor list
 */
function renderCompetitorList(competitors) {
  if (!competitors || competitors.length === 0) {
    competitorList.innerHTML = `
      <div class="text-center py-3 text-muted">
        <i class="bi bi-building me-2"></i>
        No competitors found
      </div>
    `;
    return;
  }
  
  competitorList.innerHTML = '';
  
  competitors.forEach(competitor => {
    const item = document.createElement('a');
    item.href = '#';
    item.className = `list-group-item list-group-item-action competitor-item d-flex justify-content-between align-items-center ${selectedCompetitorId === competitor.id ? 'active' : ''}`;
    item.innerHTML = `
      <span>
        <i class="bi bi-building me-2"></i>
        ${competitor.name}
      </span>
      <span class="badge bg-primary rounded-pill">${competitor.region || 'global'}</span>
    `;
    
    item.addEventListener('click', (e) => {
      e.preventDefault();
      selectedCompetitorId = competitor.id;
      
      // Update active item
      document.querySelectorAll('.competitor-item').forEach(el => {
        el.classList.remove('active');
      });
      item.classList.add('active');
      
      // Load competitor details
      loadCompetitorDetails(competitor.id);
    });
    
    competitorList.appendChild(item);
  });
}

/**
 * Load details for a specific competitor
 */
async function loadCompetitorDetails(competitorId) {
  competitorTitle.textContent = competitorData[competitorId]?.name || 'Loading...';
  
  competitorDataEl.innerHTML = `
    <div class="text-center py-3">
      <i class="bi bi-arrow-repeat spin me-2"></i>
      Loading competitor data...
    </div>
  `;
  
  tradingConditionsEl.innerHTML = '';
  featuresEl.innerHTML = '';
  
  try {
    const response = await fetch(`${API_BASE_URL}/competitors/${competitorId}`);
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load competitor details');
    }
    
    const competitor = data.data;
    renderCompetitorDetails(competitor);
    renderTradingConditions(competitor.trading_conditions || {});
    renderFeatures(competitor.features || {});
    
    // Also load gap analysis
    loadFeatureGapAnalysis(competitorId);
  } catch (error) {
    console.error('Error loading competitor details:', error);
    competitorDataEl.innerHTML = `
      <div class="alert alert-danger">
        <i class="bi bi-exclamation-triangle me-2"></i>
        Failed to load competitor details: ${error.message}
      </div>
    `;
  }
}

/**
 * Render basic competitor details
 */
function renderCompetitorDetails(competitor) {
  const lastUpdated = new Date(competitor.last_updated).toLocaleString();
  
  competitorDataEl.innerHTML = `
    <div class="row mb-4">
      <div class="col-md-6">
        <table class="table">
          <tr>
            <th>Name:</th>
            <td>${competitor.name}</td>
          </tr>
          <tr>
            <th>Website:</th>
            <td><a href="${competitor.website}" target="_blank">${competitor.website}</a></td>
          </tr>
          <tr>
            <th>Region:</th>
            <td>${competitor.region || 'Global'}</td>
          </tr>
          <tr>
            <th>Last Updated:</th>
            <td>${lastUpdated}</td>
          </tr>
        </table>
      </div>
      <div class="col-md-6">
        <div class="card h-100">
          <div class="card-body">
            <h5 class="card-title">Actions</h5>
            <div class="d-grid gap-2">
              <button class="btn btn-outline-primary" onclick="runScraper('${competitor.id}')">
                <i class="bi bi-arrow-repeat me-2"></i>
                Update Data
              </button>
              <button class="btn btn-outline-secondary" onclick="viewChanges('${competitor.id}')">
                <i class="bi bi-clock-history me-2"></i>
                View Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div id="gap-analysis" class="mb-4">
      <h5 class="mb-3">Feature Gap Analysis</h5>
      <div class="text-center py-3">
        <i class="bi bi-arrow-repeat spin me-2"></i>
        Loading analysis...
      </div>
    </div>
  `;
}

/**
 * Render trading conditions
 */
function renderTradingConditions(tradingConditions) {
  const commissions = tradingConditions.commissions || {};
  const spreads = tradingConditions.spreads || {};
  const executionSpeed = tradingConditions.executionSpeed || {};
  const slippage = tradingConditions.slippage || {};
  const leverage = tradingConditions.leverage || {};
  
  tradingConditionsEl.innerHTML = `
    <div class="accordion" id="tradingAccordion">
      <div class="accordion-item">
        <h2 class="accordion-header" id="commissionsHeading">
          <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#commissionsCollapse" aria-expanded="true" aria-controls="commissionsCollapse">
            Commissions
          </button>
        </h2>
        <div id="commissionsCollapse" class="accordion-collapse collapse show" aria-labelledby="commissionsHeading">
          <div class="accordion-body">
            <table class="data-table">
              <tr>
                <th>Asset Type</th>
                <th>Commission</th>
              </tr>
              <tr>
                <td>Stocks</td>
                <td>${formatValue(commissions.stocks)}</td>
              </tr>
              <tr>
                <td>ETFs</td>
                <td>${formatValue(commissions.etfs)}</td>
              </tr>
              <tr>
                <td>Options</td>
                <td>${formatValue(commissions.options)}</td>
              </tr>
              <tr>
                <td>Futures</td>
                <td>${formatValue(commissions.futures)}</td>
              </tr>
              <tr>
                <td>Forex</td>
                <td>${formatValue(commissions.forex)}</td>
              </tr>
              <tr>
                <td>Crypto</td>
                <td>${formatValue(commissions.crypto)}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
      
      <div class="accordion-item">
        <h2 class="accordion-header" id="spreadsHeading">
          <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#spreadsCollapse" aria-expanded="false" aria-controls="spreadsCollapse">
            Spreads
          </button>
        </h2>
        <div id="spreadsCollapse" class="accordion-collapse collapse" aria-labelledby="spreadsHeading">
          <div class="accordion-body">
            <table class="data-table">
              <tr>
                <th>Asset Type</th>
                <th>Spread</th>
              </tr>
              <tr>
                <td>Forex</td>
                <td>${formatValue(spreads.forex)} pips</td>
              </tr>
              <tr>
                <td>Indices</td>
                <td>${formatValue(spreads.indices)} pips</td>
              </tr>
              <tr>
                <td>Commodities</td>
                <td>${formatValue(spreads.commodities)} pips</td>
              </tr>
              <tr>
                <td>Crypto</td>
                <td>${formatValue(spreads.crypto)} pips</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
      
      <div class="accordion-item">
        <h2 class="accordion-header" id="executionHeading">
          <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#executionCollapse" aria-expanded="false" aria-controls="executionCollapse">
            Execution Speed & Slippage
          </button>
        </h2>
        <div id="executionCollapse" class="accordion-collapse collapse" aria-labelledby="executionHeading">
          <div class="accordion-body">
            <table class="data-table">
              <tr>
                <th>Metric</th>
                <th>Value</th>
              </tr>
              <tr>
                <td>Average Execution Speed</td>
                <td>${formatValue(executionSpeed.averageMs)} ms</td>
              </tr>
              <tr>
                <td>Orders Under 150ms</td>
                <td>${formatValue(executionSpeed.percentUnder150ms)}%</td>
              </tr>
              <tr>
                <td>Positive Slippage</td>
                <td>${formatValue(slippage.positivePercentage)}%</td>
              </tr>
              <tr>
                <td>Negative Slippage</td>
                <td>${formatValue(slippage.negativePercentage)}%</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
      
      <div class="accordion-item">
        <h2 class="accordion-header" id="leverageHeading">
          <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#leverageCollapse" aria-expanded="false" aria-controls="leverageCollapse">
            Leverage
          </button>
        </h2>
        <div id="leverageCollapse" class="accordion-collapse collapse" aria-labelledby="leverageHeading">
          <div class="accordion-body">
            <table class="data-table">
              <tr>
                <th>Asset Type</th>
                <th>Maximum Leverage</th>
              </tr>
              <tr>
                <td>Stocks</td>
                <td>${formatLeverage(leverage.stocks)}</td>
              </tr>
              <tr>
                <td>Forex</td>
                <td>${formatLeverage(leverage.forex)}</td>
              </tr>
              <tr>
                <td>Indices</td>
                <td>${formatLeverage(leverage.indices)}</td>
              </tr>
              <tr>
                <td>Commodities</td>
                <td>${formatLeverage(leverage.commodities)}</td>
              </tr>
              <tr>
                <td>Crypto</td>
                <td>${formatLeverage(leverage.crypto)}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render investment features
 */
function renderFeatures(features) {
  const investment = features.investment || {};
  
  featuresEl.innerHTML = `
    <table class="data-table">
      <tr>
        <th>Feature</th>
        <th>Availability</th>
      </tr>
      <tr>
        <td>Fractional Shares</td>
        <td>${renderFeatureAvailability(investment.fractionalShares)}</td>
      </tr>
      <tr>
        <td>Auto-Invest (Recurring)</td>
        <td>${renderFeatureAvailability(investment.autoInvest)}</td>
      </tr>
      <tr>
        <td>BTC-ETF</td>
        <td>${renderFeatureAvailability(investment.btcEtf)}</td>
      </tr>
      <tr>
        <td>Dividends</td>
        <td>${renderFeatureAvailability(investment.dividends)}</td>
      </tr>
      <tr>
        <td>Interest Rate</td>
        <td>${renderFeatureAvailability(investment.interestRate)}</td>
      </tr>
      <tr>
        <td>W8-BEN (US Dividend Taxes)</td>
        <td>${renderFeatureAvailability(investment.w8ben)}</td>
      </tr>
      <tr>
        <td>Pre/After-Market Trading</td>
        <td>${renderFeatureAvailability(investment.preAfterMarket)}</td>
      </tr>
      <tr>
        <td>Short Selling</td>
        <td>${renderFeatureAvailability(investment.shorts)}</td>
      </tr>
    </table>
  `;
}

/**
 * Load feature gap analysis
 */
async function loadFeatureGapAnalysis(competitorId) {
  const gapAnalysisEl = document.getElementById('gap-analysis');
  
  try {
    const response = await fetch(`${API_BASE_URL}/analysis/feature-gap/${competitorId}`);
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load feature gap analysis');
    }
    
    const analysis = data.data;
    
    let missingFeaturesHtml = '<p class="text-muted">No missing features detected</p>';
    if (analysis.missingFeatures && analysis.missingFeatures.length > 0) {
      missingFeaturesHtml = `
        <ul class="list-group">
          ${analysis.missingFeatures.map(item => `
            <li class="list-group-item d-flex justify-content-between align-items-center">
              ${item.feature}
              <span class="badge bg-secondary">${item.competitor}</span>
            </li>
          `).join('')}
        </ul>
      `;
    }
    
    let uniqueFeaturesHtml = '<p class="text-muted">No unique features detected</p>';
    if (analysis.uniqueFeatures && analysis.uniqueFeatures.length > 0) {
      uniqueFeaturesHtml = `
        <ul class="list-group">
          ${analysis.uniqueFeatures.map(item => `
            <li class="list-group-item d-flex justify-content-between align-items-center">
              ${item.feature}
              <span class="badge bg-success">Unique</span>
            </li>
          `).join('')}
        </ul>
      `;
    }
    
    gapAnalysisEl.innerHTML = `
      <h5 class="mb-3">Feature Gap Analysis</h5>
      
      <div class="row">
        <div class="col-md-6">
          <div class="card mb-3">
            <div class="card-header bg-danger text-white">
              Missing Features
            </div>
            <div class="card-body">
              ${missingFeaturesHtml}
            </div>
          </div>
        </div>
        
        <div class="col-md-6">
          <div class="card mb-3">
            <div class="card-header bg-success text-white">
              Unique Features
            </div>
            <div class="card-body">
              ${uniqueFeaturesHtml}
            </div>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading feature gap analysis:', error);
    gapAnalysisEl.innerHTML = `
      <h5 class="mb-3">Feature Gap Analysis</h5>
      <div class="alert alert-warning">
        <i class="bi bi-exclamation-triangle me-2"></i>
        Failed to load feature gap analysis: ${error.message}
      </div>
    `;
  }
}

/**
 * Load alerts
 */
async function loadAlerts() {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts`);
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load alerts');
    }
    
    alertsData = data.data;
    renderAlerts(alertsData);
  } catch (error) {
    console.error('Error loading alerts:', error);
    alertsList.innerHTML = `
      <li class="list-group-item border-0 text-center text-danger">
        <i class="bi bi-exclamation-triangle me-2"></i>
        Failed to load alerts
      </li>
    `;
  }
}

/**
 * Render alerts
 */
function renderAlerts(alerts) {
  alertsCount.textContent = alerts.length;
  
  if (alerts.length > 0) {
    alertBadge.textContent = alerts.length;
    alertBadge.style.display = 'inline-block';
  } else {
    alertBadge.style.display = 'none';
  }
  
  if (!alerts || alerts.length === 0) {
    alertsList.innerHTML = `
      <li class="list-group-item border-0 text-center text-muted">
        No new alerts
      </li>
    `;
    return;
  }
  
  alertsList.innerHTML = '';
  
  alerts.slice(0, 5).forEach(alert => {
    const timestamp = new Date(alert.created_at).toLocaleString();
    
    const item = document.createElement('li');
    item.className = `alert-item ${alert.is_read ? 'read' : ''}`;
    item.innerHTML = `
      <div class="d-flex justify-content-between">
        <strong>${alert.competitor_id}</strong>
        <button class="btn btn-sm ${alert.is_read ? 'btn-secondary' : 'btn-primary'}" onclick="markAlertAsRead('${alert.id}')">
          <i class="bi bi-check"></i>
        </button>
      </div>
      <div>${alert.message}</div>
      <div class="timestamp">${timestamp}</div>
    `;
    
    alertsList.appendChild(item);
  });
  
  if (alerts.length > 5) {
    const moreItem = document.createElement('li');
    moreItem.className = 'list-group-item text-center';
    moreItem.innerHTML = `
      <a href="#" class="text-primary">
        View ${alerts.length - 5} more alerts
      </a>
    `;
    alertsList.appendChild(moreItem);
  }
}

/**
 * Run a specific scraper
 */
async function runScraper(scraperId) {
  try {
    const response = await fetch(`${API_BASE_URL}/scrapers/${scraperId}/run`, {
      method: 'POST'
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to run scraper');
    }
    
    // Show success message
    alert('Scraper started successfully. Data will be updated soon.');
    
    // Reload data after a short delay
    setTimeout(() => {
      loadCompetitors();
      loadAlerts();
    }, 5000);
  } catch (error) {
    console.error('Error running scraper:', error);
    alert(`Failed to run scraper: ${error.message}`);
  }
}

/**
 * Run all scrapers
 */
async function runAllScrapers() {
  try {
    const response = await fetch(`${API_BASE_URL}/scrapers/run-all`, {
      method: 'POST'
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to run scrapers');
    }
    
    // Show success message
    alert('All scrapers started successfully. Data will be updated soon.');
    
    // Reload data after a short delay
    setTimeout(() => {
      loadCompetitors();
      loadAlerts();
    }, 5000);
  } catch (error) {
    console.error('Error running scrapers:', error);
    alert(`Failed to run scrapers: ${error.message}`);
  }
}

/**
 * Mark alert as read
 */
async function markAlertAsRead(alertId) {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts/${alertId}/read`, {
      method: 'PUT'
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to mark alert as read');
    }
    
    // Reload alerts
    loadAlerts();
  } catch (error) {
    console.error('Error marking alert as read:', error);
    alert(`Failed to mark alert as read: ${error.message}`);
  }
}

/**
 * View changes for a competitor
 */
function viewChanges(competitorId) {
  // To be implemented
  alert('Change history view not yet implemented');
}

// Helper functions

/**
 * Format value for display
 */
function formatValue(value) {
  if (value === null || value === undefined) {
    return '<span class="text-muted">N/A</span>';
  }
  
  return value;
}

/**
 * Format leverage value
 */
function formatLeverage(value) {
  if (value === null || value === undefined) {
    return '<span class="text-muted">N/A</span>';
  }
  
  return `${value}:1`;
}

/**
 * Render feature availability
 */
function renderFeatureAvailability(available) {
  if (available === null || available === undefined) {
    return `
      <span>
        <span class="feature-indicator feature-unknown"></span>
        Unknown
      </span>
    `;
  }
  
  if (available === true) {
    return `
      <span>
        <span class="feature-indicator feature-available"></span>
        Available
      </span>
    `;
  }
  
  return `
    <span>
      <span class="feature-indicator feature-unavailable"></span>
      Not Available
    </span>
  `;
}
