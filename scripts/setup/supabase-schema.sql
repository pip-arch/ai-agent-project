-- CompetitorWatch AI Database Schema

-- Competitors table
CREATE TABLE IF NOT EXISTS competitors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  website TEXT,
  region TEXT,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  trading_conditions JSONB DEFAULT '{}'::jsonb,
  features JSONB DEFAULT '{}'::jsonb
);

-- Historical snapshots for trend analysis
CREATE TABLE IF NOT EXISTS competitor_snapshots (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  competitor_id TEXT REFERENCES competitors(id) ON DELETE CASCADE,
  snapshot_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  trading_conditions JSONB DEFAULT '{}'::jsonb,
  features JSONB DEFAULT '{}'::jsonb
);

-- Alerts for significant changes
CREATE TABLE IF NOT EXISTS alerts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  competitor_id TEXT REFERENCES competitors(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  change_type TEXT,
  change_path TEXT,
  old_value TEXT,
  new_value TEXT,
  percent_change DECIMAL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_competitor_snapshots_competitor_id ON competitor_snapshots(competitor_id);
CREATE INDEX IF NOT EXISTS idx_competitor_snapshots_date ON competitor_snapshots(snapshot_date);
CREATE INDEX IF NOT EXISTS idx_alerts_competitor_id ON alerts(competitor_id);
CREATE INDEX IF NOT EXISTS idx_alerts_is_read ON alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);

-- Create a function to clean up old snapshots
CREATE OR REPLACE FUNCTION cleanup_old_snapshots()
RETURNS void AS $$
BEGIN
  -- Delete snapshots older than 90 days
  DELETE FROM competitor_snapshots
  WHERE snapshot_date < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to clean up old snapshots weekly
CREATE OR REPLACE FUNCTION schedule_cleanup_old_snapshots()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM cleanup_old_snapshots();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a view for quick competitor comparison
CREATE OR REPLACE VIEW competitor_comparison AS
SELECT 
  c.id,
  c.name,
  c.region,
  c.trading_conditions->'commissions'->'stocks' AS stock_commission,
  c.trading_conditions->'commissions'->'etfs' AS etf_commission,
  c.trading_conditions->'spreads'->'forex' AS forex_spread,
  c.trading_conditions->'executionSpeed'->'averageMs' AS execution_speed_ms,
  c.trading_conditions->'leverage'->'stocks' AS stock_leverage,
  c.features->'investment'->'fractionalShares' AS has_fractional_shares,
  c.features->'investment'->'autoInvest' AS has_auto_invest,
  c.features->'investment'->'dividends' AS has_dividends,
  c.last_updated
FROM competitors c;

-- Create a function to get significant changes between snapshots
CREATE OR REPLACE FUNCTION get_significant_changes(competitor_id TEXT, threshold DECIMAL DEFAULT 0.05)
RETURNS TABLE (
  change_path TEXT,
  change_type TEXT,
  old_value JSONB,
  new_value JSONB,
  percent_change DECIMAL
) AS $$
DECLARE
  current_snapshot RECORD;
  previous_snapshot RECORD;
BEGIN
  -- Get the two most recent snapshots
  SELECT * INTO current_snapshot FROM competitor_snapshots
  WHERE competitor_id = $1
  ORDER BY snapshot_date DESC
  LIMIT 1;
  
  SELECT * INTO previous_snapshot FROM competitor_snapshots
  WHERE competitor_id = $1 AND snapshot_date < current_snapshot.snapshot_date
  ORDER BY snapshot_date DESC
  LIMIT 1;
  
  -- Return empty if not enough history
  IF current_snapshot IS NULL OR previous_snapshot IS NULL THEN
    RETURN;
  END IF;
  
  -- This is a simplified placeholder - in a real implementation,
  -- you would write a more complex function to compare JSONB objects
  -- and detect significant changes
  
  -- Example placeholder return
  RETURN QUERY
  SELECT 
    'placeholder.path' AS change_path,
    'changed' AS change_type,
    '{"value": 0}'::jsonb AS old_value,
    '{"value": 0}'::jsonb AS new_value,
    0.0 AS percent_change
  LIMIT 0;
END;
$$ LANGUAGE plpgsql;
