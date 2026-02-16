/**
 * Scam Detection Engine
 * Uses keyword-based rules and pattern analysis to detect scam indicators
 */

// Scam indicator keywords and patterns
const SCAM_INDICATORS = {
  // Urgency tactics
  urgency: {
    keywords: [
      'act now', 'urgent', 'immediately', 'hurry', 'deadline', 'today only',
      'last chance', 'limited time', 'asap', 'right away', 'instant',
      'don\'t wait', 'only today', 'expires', 'running out', 'hurry up',
      'urgent action', 'immediate attention', 'time sensitive'
    ],
    weight: 15,
    description: 'Urgency tactics to pressure quick decisions'
  },

  // Upfront payment requests
  upfront: {
    keywords: [
      'pay first', 'registration fee', 'deposit required', 'advance payment',
      'processing fee', 'training fee', 'pay to join', 'initial fee',
      'startup cost', 'membership fee', 'admin charge', 'verification fee',
      'join fee', 'onboarding fee', 'setup fee', 'activation fee'
    ],
    weight: 20,
    description: 'Requests for payment before work begins'
  },

  // Too good to be true
  tooGood: {
    keywords: [
      'guaranteed income', 'earn $', 'make money fast', 'work from home',
      'no experience needed', 'unlimited income', 'get rich', 'easy money',
      'passive income', 'financial freedom', 'big money', 'extra cash',
      'double your money', 'high earning', 'profit sharing', 'weekly pay',
      'monthly income', 'earn from home', 'work anywhere'
    ],
    weight: 18,
    description: 'Unrealistic promises that seem too good to be true'
  },

  // Vague job descriptions
  vague: {
    keywords: [
      'easy work', 'simple task', 'flexible hours', 'anyone can do',
      'no skills required', 'no experience', 'work when you want',
      'unlimited potential', 'great opportunity', 'career growth',
      'network marketing', 'mlm', 'part-time', 'full-time flexible'
    ],
    weight: 12,
    description: 'Vague job descriptions without specifics'
  },

  // Suspicious contact methods
  contact: {
    keywords: [
      'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'protonmail.com',
      'telegram', 'whatsapp', 'discord', 'personal email', 'personal number',
      'call me', 'text me', 'message me on'
    ],
    weight: 10,
    description: 'Suspicious or unprofessional contact information'
  },

  // Pressure tactics
  pressure: {
    keywords: [
      'don\'t miss out', 'won\'t last', 'spots limited', 'only few left',
      'exclusive offer', 'special deal', 'apply now', 'sign up today',
      'reserve your spot', 'lock in', 'before it\'s gone'
    ],
    weight: 12,
    description: 'Pressure tactics to prevent careful consideration'
  },

  // Fake credentials
  fakeCredentials: {
    keywords: [
      'certified', 'accredited', 'award winning', 'top rated', '#1',
      'best in', 'leading', 'trusted by', 'officially', 'legally'
    ],
    weight: 8,
    description: 'Potentially fake or unverified credentials'
  },

  // Cryptocurrency/investment scams
  crypto: {
    keywords: [
      'bitcoin', 'ethereum', 'crypto', 'cryptocurrency', 'blockchain',
      'investment plan', 'trading bot', 'auto trade', 'passive crypto',
      'mining', 'double your btc', 'bitcoin doubling', 'free crypto'
    ],
    weight: 20,
    description: 'Cryptocurrency and investment related scams'
  }
};

/**
 * Analyze text for scam indicators
 * @param {string} text - The text to analyze
 * @returns {Object} - Analysis results
 */
function analyzeText(text) {
  if (!text || typeof text !== 'string') {
    return {
      riskScore: 0,
      riskLevel: 'safe',
      detectedFactors: [],
      detectedKeywords: {},
      analysis: 'No text provided for analysis',
      recommendation: 'Please provide text to analyze'
    };
  }

  const textLower = text.toLowerCase();
  const detectedFactors = [];
  const detectedKeywords = {};
  let totalScore = 0;

  // Check each category
  for (const [category, data] of Object.entries(SCAM_INDICATORS)) {
    const matches = data.keywords.filter(keyword => 
      textLower.includes(keyword.toLowerCase())
    );

    if (matches.length > 0) {
      detectedFactors.push(category);
      detectedKeywords[category] = matches;
      
      // Calculate score: base weight + bonus for multiple matches
      const categoryScore = data.weight + (matches.length - 1) * 5;
      totalScore += Math.min(categoryScore, data.weight * 2);
    }
  }

  // Additional heuristics
  // Check for excessive punctuation (sign of spam)
  const exclamationCount = (text.match(/!/g) || []).length;
  if (exclamationCount > 3) {
    totalScore += 5;
    if (!detectedFactors.includes('pressure')) {
      detectedFactors.push('pressure');
      detectedKeywords.excessivePunctuation = [`${exclamationCount} exclamation marks`];
    }
  }

  // Check for ALL CAPS words (common in scam emails)
  const capsWords = text.match(/\b[A-Z]{4,}\b/g) || [];
  if (capsWords.length > 2) {
    totalScore += 5;
    if (!detectedFactors.includes('urgency')) {
      detectedFactors.push('urgency');
      detectedKeywords.excessiveCaps = capsWords;
    }
  }

  // Check for money symbols
  const hasMoneySymbol = /[$€£¥]/.test(text);
  const hasLargeNumbers = /\d{4,}/.test(text);
  if (hasMoneySymbol && hasLargeNumbers) {
    totalScore += 3;
  }

  // Check for suspicious URLs
  const hasSuspiciousUrl = /bit\.ly|tinyurl|shorturl|goo\.gl/.test(textLower);
  if (hasSuspiciousUrl) {
    totalScore += 10;
    if (!detectedFactors.includes('suspiciousLinks')) {
      detectedFactors.push('suspiciousLinks');
      detectedKeywords.suspiciousLinks = ['Shortened URL detected'];
    }
  }

  // Check for request for personal information
  const personalInfoRequest = /bank account|credit card|ssn|social security|aadhaar|pan card|password|pin/i.test(text);
  if (personalInfoRequest) {
    totalScore += 15;
    if (!detectedFactors.includes('personalInfo')) {
      detectedFactors.push('personalInfo');
      detectedKeywords.personalInfo = ['Request for sensitive personal information'];
    }
  }

  // Normalize score to 0-100
  const riskScore = Math.min(Math.round(totalScore), 100);

  // Determine risk level
  const riskLevel = getRiskLevel(riskScore);

  // Generate analysis and recommendation
  const analysis = generateAnalysis(detectedFactors, detectedKeywords, riskScore);
  const recommendation = generateRecommendation(riskLevel);

  return {
    riskScore,
    riskLevel,
    detectedFactors,
    detectedKeywords,
    analysis,
    recommendation
  };
}

/**
 * Determine risk level based on score
 */
function getRiskLevel(score) {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  if (score >= 15) return 'low';
  return 'safe';
}

/**
 * Generate human-readable analysis
 */
function generateAnalysis(factors, keywords, score) {
  if (factors.length === 0) {
    return 'No significant risk factors detected. This appears to be a normal message.';
  }

  const factorDescriptions = {
    urgency: 'Uses urgency tactics to pressure quick decisions',
    upfront: 'Requests upfront payment or fees',
    tooGood: 'Makes unrealistic promises',
    vague: 'Has vague job or opportunity description',
    contact: 'Uses unprofessional contact methods',
    pressure: 'Applies pressure tactics',
    fakeCredentials: 'Claims unverified credentials',
    crypto: 'Involves cryptocurrency or investment',
    suspiciousLinks: 'Contains suspicious shortened links',
    personalInfo: 'Requests sensitive personal information',
    excessivePunctuation: 'Contains excessive punctuation',
    excessiveCaps: 'Uses excessive capital letters'
  };

  const descriptions = factors.map(f => factorDescriptions[f] || f).join('. ');
  
  let analysis = `Found ${factors.length} risk factor${factors.length > 1 ? 's' : ''}: ${descriptions}.`;
  
  if (score >= 70) {
    analysis += ' This message shows strong indicators of a scam.';
  } else if (score >= 40) {
    analysis += ' This message shows some suspicious characteristics.';
  } else {
    analysis += ' This message has minor concerns but may be legitimate.';
  }

  return analysis;
}

/**
 * Generate recommendation based on risk level
 */
function generateRecommendation(riskLevel) {
  const recommendations = {
    high: '⚠️ HIGH RISK: Do not engage with this message. Do not send any money or personal information. Block and report this contact. This appears to be a scam.',
    medium: '⚡ MEDIUM RISK: Exercise caution. Verify the sender\'s identity through official channels before responding. Do not share personal or financial information.',
    low: '💡 LOW RISK: This message has minor concerns. Proceed with normal caution and verify any claims before taking action.',
    safe: '✅ SAFE: No significant risk factors detected. However, always exercise general caution with online interactions.'
  };

  return recommendations[riskLevel] || recommendations.safe;
}

/**
 * Get all supported scam categories
 */
function getCategories() {
  return Object.entries(SCAM_INDICATORS).map(([key, value]) => ({
    id: key,
    description: value.description,
    keywords: value.keywords.slice(0, 10) // Return sample keywords
  }));
}

module.exports = {
  analyzeText,
  getCategories,
  SCAM_INDICATORS
};

