const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const {
  getAllAchievements,
  getAchievementsByCategory,
  getMyAchievements,
  checkAchievements,
  getLeaderboard,
  getFriendsLeaderboard,
  getStreak,
  getDailyGoal,
  updateDailyGoal
} = require('../controllers/gamificationController');

// Public routes
router.get('/achievements', getAllAchievements);
router.get('/achievements/category/:category', getAchievementsByCategory);
router.get('/leaderboard', optionalAuth, getLeaderboard);

// Protected routes
router.get('/achievements/my-achievements', protect, getMyAchievements);
router.post('/achievements/check', protect, checkAchievements);
router.get('/leaderboard/friends', protect, getFriendsLeaderboard);
router.get('/streak', protect, getStreak);
router.get('/daily-goal', protect, getDailyGoal);
router.put('/daily-goal', protect, updateDailyGoal);

module.exports = router;
