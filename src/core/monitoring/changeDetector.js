/**
 * Change Detector
 * Monitors competitor data for significant changes and generates alerts
 */
const { createClient } = require('@supabase/supabase-js');
const config = require('../../config');
const competitorAnalyzer = require('../analysis/competitorAnalyzer');

class ChangeDetector {
  constructor() {
    // Initialize Supabase client
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_KEY
    );
    
    this.changeThreshold = config.analysis.changeThreshold;
  }

  /**
   * Detect changes for a specific competitor
   */
  async detectChangesForCompetitor(competitorId) {
    try {
      // Get competitor history
      const history = await competitorAnalyzer.getCompetitorHistory(competitorId, 2);
      
      if (history.length < 2) {
        console.log(`Not enough history for competitor ${competitorId} to detect changes`);
        return null;
      }
      
      // Get current and previous snapshots
      const current = history[0];
      const previous = history[1];
      
      // Detect changes
      const changes = competitorAnalyzer.detectChanges(current, previous);
      
      // If significant changes detected, create alerts
      if (changes.hasSignificantChanges) {
        await this.createChangeAlerts(competitorId, changes);
      }
      
      return changes;
    } catch (error) {
      console.error(`Failed to detect changes: ${error.message}`);
      return null;
    }
  }

  /**
   * Detect changes for all competitors
   */
  async detectChangesForAllCompetitors() {
    try {
      // Get all competitors
      const { data: competitors, error } = await this.supabase
        .from('competitors')
        .select('id, name');
      
      if (error) throw error;
      
      const results = {};
      
      // Process each competitor
      for (const competitor of competitors) {
        const changes = await this.detectChangesForCompetitor(competitor.id);
        if (changes) {
          results[competitor.id] = {
            name: competitor.name,
            hasChanges: changes.hasSignificantChanges
          };
        }
      }
      
      return results;
    } catch (error) {
      console.error(`Failed to detect changes for all competitors: ${error.message}`);
      return null;
    }
  }

  /**
   * Create alerts for significant changes
   */
  async createChangeAlerts(competitorId, changes) {
    try {
      const { data: competitor, error } = await this.supabase
        .from('competitors')
        .select('name')
        .eq('id', competitorId)
        .single();
      
      if (error) throw error;
      
      // Flatten changes for easier processing
      const flatChanges = [
        ...competitorAnalyzer.flattenChanges(changes.tradingConditions),
        ...competitorAnalyzer.flattenChanges(changes.features)
      ];
      
      // Filter for significant changes
      const significantChanges = flatChanges.filter(change => {
        if (change.changeType === 'added' || change.changeType === 'removed') {
          return true;
        }
        
        if (change.percentChange && Math.abs(change.percentChange) >= this.changeThreshold * 100) {
          return true;
        }
        
        return false;
      });
      
      // Create alerts for each significant change
      for (const change of significantChanges) {
        await this.createAlert({
          competitorId,
          competitorName: competitor.name,
          changePath: change.path,
          changeType: change.changeType,
          oldValue: change.old,
          newValue: change.new,
          percentChange: change.percentChange
        });
      }
      
      return true;
    } catch (error) {
      console.error(`Failed to create change alerts: ${error.message}`);
      return false;
    }
  }

  /**
   * Create a single alert
   */
  async createAlert(alertData) {
    try {
      // Format alert message
      let message = `${alertData.competitorName}: `;
      
      switch (alertData.changeType) {
        case 'added':
          message += `Added ${alertData.changePath} with value ${alertData.newValue}`;
          break;
        case 'removed':
          message += `Removed ${alertData.changePath} (was ${alertData.oldValue})`;
          break;
        case 'changed':
          message += `Changed ${alertData.changePath} from ${alertData.oldValue} to ${alertData.newValue}`;
          if (alertData.percentChange) {
            const direction = alertData.percentChange > 0 ? 'increase' : 'decrease';
            message += ` (${Math.abs(alertData.percentChange).toFixed(2)}% ${direction})`;
          }
          break;
      }
      
      // Create alert in database
      const { error } = await this.supabase
        .from('alerts')
        .insert({
          competitor_id: alertData.competitorId,
          message,
          change_type: alertData.changeType,
          change_path: alertData.changePath,
          old_value: String(alertData.oldValue),
          new_value: String(alertData.newValue),
          percent_change: alertData.percentChange,
          is_read: false,
          created_at: new Date()
        });
      
      if (error) throw error;
      
      console.log(`Created alert: ${message}`);
      return true;
    } catch (error) {
      console.error(`Failed to create alert: ${error.message}`);
      return false;
    }
  }

  /**
   * Get unread alerts
   */
  async getUnreadAlerts() {
    try {
      const { data, error } = await this.supabase
        .from('alerts')
        .select('*')
        .eq('is_read', false)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error(`Failed to get unread alerts: ${error.message}`);
      return [];
    }
  }

  /**
   * Mark alert as read
   */
  async markAlertAsRead(alertId) {
    try {
      const { error } = await this.supabase
        .from('alerts')
        .update({ is_read: true })
        .eq('id', alertId);
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error(`Failed to mark alert as read: ${error.message}`);
      return false;
    }
  }
}

module.exports = new ChangeDetector();
