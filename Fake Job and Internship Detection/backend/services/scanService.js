const { analyzeText } = require('./scamDetector');

class ScanService {
  constructor() {
    this.scans = new Map(); // In-memory storage (use database in production)
  }

  // Analyze text for scam indicators
  async analyzeText(text, userId = null) {
    const analysis = analyzeText(text);
    
    // Create scan record
    const scan = {
      id: this.generateId(),
      userId,
      text: this.sanitizeText(text),
      timestamp: new Date().toISOString(),
      riskScore: analysis.riskScore,
      riskLevel: analysis.riskLevel,
      factors: analysis.detectedFactors,
      keywords: analysis.detectedKeywords,
      recommendation: analysis.recommendation,
      analysis: analysis.analysis
    };

    // Store scan
    this.scans.set(scan.id, scan);

    return scan;
  }

  // Get scan by ID
  getScan(scanId) {
    return this.scans.get(scanId) || null;
  }

  // Get user's scan history
  getUserScans(userId, limit = 50) {
    const userScans = Array.from(this.scans.values())
      .filter(scan => scan.userId === userId)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
    return userScans;
  }

  // Get global statistics
  getGlobalStats() {
    const allScans = Array.from(this.scans.values());
    
    const stats = {
      totalScans: allScans.length,
      highRiskCount: allScans.filter(s => s.riskLevel === 'high').length,
      mediumRiskCount: allScans.filter(s => s.riskLevel === 'medium').length,
      lowRiskCount: allScans.filter(s => s.riskLevel === 'low').length,
      safeCount: allScans.filter(s => s.riskLevel === 'safe').length,
      commonFactors: this.getCommonFactors(allScans),
      recentScans: allScans.slice(-10).reverse()
    };

    return stats;
  }

  getCommonFactors(scans) {
    const factorCounts = {};
    
    scans.forEach(scan => {
      scan.factors.forEach(factor => {
        factorCounts[factor] = (factorCounts[factor] || 0) + 1;
      });
    });

    return Object.entries(factorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([factor, count]) => ({ factor, count }));
  }

  generateId() {
    return 'scan_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  sanitizeText(text) {
    // Truncate long texts for storage efficiency
    if (text.length > 5000) {
      return text.substring(0, 5000) + '...[truncated]';
    }
    return text;
  }
}

module.exports = new ScanService();

