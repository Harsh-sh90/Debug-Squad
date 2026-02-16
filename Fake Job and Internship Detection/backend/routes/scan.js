const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const scanService = require('../services/scanService');
const { getCategories } = require('../utils/scamDetector');

// Free tier scan limits
const FREE_SCANS_PER_DAY = 100;
const PREMIUM_SCANS_PER_DAY = 1000;

// In-memory user store for scan counting (use database in production)
const userScanCounts = new Map();

/**
 * @route   POST /api/scan/analyze
 * @desc    Analyze text for scam indicators
 * @access  Private
 */
router.post('/analyze', [
  protect,
  body('text').trim().notEmpty().withMessage('Text is required for analysis')
], async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { text } = req.body;
    const userId = req.user.userId;

    // Check rate limit
    const scanCount = getTodayScanCount(userId);
    const limit = getScanLimit(userId);

    if (scanCount >= limit) {
      return res.status(429).json({
        success: false,
        message: `Daily scan limit reached. You have used ${scanCount}/${limit} scans today.`,
        limit,
        used: scanCount,
        upgradeRequired: true
      });
    }

    // Perform analysis
    const result = await scanService.analyzeText(text, userId);

    // Increment scan count
    incrementScanCount(userId);

    res.json({
      success: true,
      result: {
        id: result.id,
        riskScore: result.riskScore,
        riskLevel: result.riskLevel,
        factors: result.factors,
        keywords: result.keywords,
        analysis: result.analysis,
        recommendation: result.recommendation,
        timestamp: result.timestamp
      },
      usage: {
        limit,
        used: scanCount + 1,
        remaining: limit - (scanCount + 1)
      }
    });
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Error analyzing text'
    });
  }
});

/**
 * @route   POST /api/scan/analyze-free
 * @desc    Analyze text without authentication (limited)
 * @access  Public
 */
router.post('/analyze-free', [
  body('text').trim().notEmpty().withMessage('Text is required for analysis')
], async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { text } = req.body;

    // Perform analysis (no user tracking for free scans)
    const result = await scanService.analyzeText(text, null);

    res.json({
      success: true,
      result: {
        id: result.id,
        riskScore: result.riskScore,
        riskLevel: result.riskLevel,
        factors: result.factors,
        keywords: result.keywords,
        analysis: result.analysis,
        recommendation: result.recommendation,
        timestamp: result.timestamp
      },
      note: 'Free scan - results are not saved'
    });
  } catch (error) {
    console.error('Free scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Error analyzing text'
    });
  }
});

/**
 * @route   GET /api/scan/history
 * @desc    Get user's scan history
 * @access  Private
 */
router.get('/history', protect, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const scans = scanService.getUserScans(req.user.userId, limit);

    res.json({
      success: true,
      scans,
      count: scans.length
    });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching scan history'
    });
  }
});

/**
 * @route   GET /api/scan/:id
 * @desc    Get specific scan result
 * @access  Private
 */
router.get('/:id', protect, (req, res) => {
  try {
    const scan = scanService.getScan(req.params.id);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan not found'
      });
    }

    // Check ownership
    if (scan.userId && scan.userId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this scan'
      });
    }

    res.json({
      success: true,
      scan
    });
  } catch (error) {
    console.error('Get scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching scan'
    });
  }
});

/**
 * @route   GET /api/scan/stats/global
 * @desc    Get global scan statistics
 * @access  Public
 */
router.get('/stats/global', (req, res) => {
  try {
    const stats = scanService.getGlobalStats();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
});

/**
 * @route   GET /api/scan/categories
 * @desc    Get all scam detection categories
 * @access  Public
 */
router.get('/categories', (req, res) => {
  try {
    const categories = getCategories();

    res.json({
      success: true,
      categories
    });
  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories'
    });
  }
});

// Helper functions
function getTodayScanCount(userId) {
  const today = new Date().toDateString();
  const key = `${userId}:${today}`;
  return userScanCounts.get(key) || 0;
}

function incrementScanCount(userId) {
  const today = new Date().toDateString();
  const key = `${userId}:${today}`;
  const current = userScanCounts.get(key) || 0;
  userScanCounts.set(key, current + 1);
}

function getScanLimit(userId) {
  // Check user subscription (would normally check database)
  // For now, return free tier limit
  return FREE_SCANS_PER_DAY;
}

module.exports = router;

