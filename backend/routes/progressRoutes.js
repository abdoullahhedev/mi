const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getOverallProgress,
  getCourseProgress,
  getLessonProgress,
  getProgressHistory,
  getExerciseHistory,
  resetLessonProgress
} = require('../controllers/progressController');

// All routes are protected
router.get('/', protect, getOverallProgress);
router.get('/course/:courseId', protect, getCourseProgress);
router.get('/lesson/:lessonId', protect, getLessonProgress);
router.get('/history', protect, getProgressHistory);
router.get('/exercises', protect, getExerciseHistory);
router.post('/lesson/:lessonId/reset', protect, resetLessonProgress);

module.exports = router;
