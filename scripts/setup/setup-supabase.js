/**
 * Supabase Database Setup Script
 * This script initializes the Supabase database with the required schema
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: SUPABASE_URL and SUPABASE_KEY environment variables must be set');
  console.error('Please copy .env.example to .env and fill in the required values');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Load schema SQL
const schemaPath = path.join(__dirname, 'supabase-schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

// Split SQL into separate statements
const statements = schemaSql
  .replace(/--.*$/gm, '') // Remove comments
  .split(';')
  .map(statement => statement.trim())
  .filter(statement => statement.length > 0);

async function setupDatabase() {
  console.log('Setting up Supabase database schema...');
  
  try {
    // Execute each statement
    for (const statement of statements) {
      console.log(`Executing: ${statement.slice(0, 50)}...`);
      
      const { error } = await supabase.rpc('exec_sql', { sql: statement });
      
      if (error) {
        console.error(`Error executing statement: ${error.message}`);
        console.error('Statement:', statement);
      }
    }
    
    console.log('Database schema setup complete!');
    
    // Add sample data
    await addSampleData();
    
    console.log('Database initialization complete!');
  } catch (error) {
    console.error('Error setting up database:', error.message);
  }
}

async function addSampleData() {
  console.log('Adding sample data...');
  
  // Example competitor
  const exampleCompetitor = {
    id: 'example-competitor',
    name: 'Example Trading Platform',
    website: 'https://www.exampletrader.com',
    region: 'global',
    last_updated: new Date(),
    trading_conditions: {
      commissions: {
        stocks: 5.99,
        etfs: 3.99,
        options: 0.65,
        futures: 1.50,
        forex: 0.8,
        crypto: 1.2
      },
      spreads: {
        forex: 1.2,
        indices: 0.8,
        commodities: 1.5,
        crypto: 2.5
      },
      executionSpeed: {
        averageMs: 135,
        percentUnder150ms: 92
      },
      slippage: {
        positivePercentage: 78,
        negativePercentage: 22
      },
      leverage: {
        stocks: 5,
        forex: 30,
        indices: 20,
        commodities: 10,
        crypto: 3
      }
    },
    features: {
      investment: {
        fractionalShares: true,
        autoInvest: true,
        btcEtf: false,
        dividends: true,
        interestRate: true,
        w8ben: true,
        preAfterMarket: false,
        shorts: true
      }
    }
  };
  
  // Insert example competitor
  const { error: competitorError } = await supabase
    .from('competitors')
    .upsert(exampleCompetitor);
  
  if (competitorError) {
    console.error('Error adding example competitor:', competitorError.message);
    return;
  }
  
  // Add a historical snapshot
  const snapshot = {
    competitor_id: exampleCompetitor.id,
    snapshot_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    trading_conditions: {
      ...exampleCompetitor.trading_conditions,
      commissions: {
        ...exampleCompetitor.trading_conditions.commissions,
        stocks: 6.99  // Higher price in the past
      }
    },
    features: exampleCompetitor.features
  };
  
  const { error: snapshotError } = await supabase
    .from('competitor_snapshots')
    .insert(snapshot);
  
  if (snapshotError) {
    console.error('Error adding historical snapshot:', snapshotError.message);
    return;
  }
  
  // Add a sample alert
  const alert = {
    competitor_id: exampleCompetitor.id,
    message: 'Stock commission reduced from $6.99 to $5.99',
    change_type: 'changed',
    change_path: 'commissions.stocks',
    old_value: '6.99',
    new_value: '5.99',
    percent_change: -14.3,
    is_read: false,
    created_at: new Date()
  };
  
  const { error: alertError } = await supabase
    .from('alerts')
    .insert(alert);
  
  if (alertError) {
    console.error('Error adding sample alert:', alertError.message);
    return;
  }
  
  console.log('Sample data added successfully!');
}

// Run setup
setupDatabase().catch(err => {
  console.error('Unhandled error during setup:', err);
  process.exit(1);
});
