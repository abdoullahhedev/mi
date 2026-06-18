const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { admin } = require('../middleware/auth');
const { exerciseLimiter } = require('../middleware/rateLimiter');
const {
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  submitAnswer,
  getPracticeExercises,
  getReviewExercises,
  getExerciseTypes
} = require('../controllers/exerciseController');

// Public routes
router.get('/:id', optionalAuth, getExercise);
router.get('/types', getExerciseTypes);

// Protected routes
router.post('/:id/submit', protect, exerciseLimiter, submitAnswer);
router.get('/practice', protect, getPracticeExercises);
router.get('/review', protect, getReviewExercises);

// Admin routes
router.post('/lesson/:lessonId/exercises', protect, admin, createExercise);
router.put('/:id', protect, admin, updateExercise);
router.delete('/:id', protect, admin, deleteExercise);

module.exports = router;
