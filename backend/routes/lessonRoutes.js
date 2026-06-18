const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { admin } = require('../middleware/auth');
const {
  getLessonsByCourse,
  getLesson,
  createLesson,
  updateLesson,
  deleteLesson,
  completeLesson,
  startLesson,
  getLessonExercises
} = require('../controllers/lessonController');

// Public routes
router.get('/course/:courseId/lessons', optionalAuth, getLessonsByCourse);
router.get('/:id', optionalAuth, getLesson);
router.get('/:id/exercises', optionalAuth, getLessonExercises);

// Protected routes
router.post('/:id/complete', protect, completeLesson);
router.post('/:id/start', protect, startLesson);

// Admin routes
router.post('/course/:courseId/lessons', protect, admin, createLesson);
router.put('/:id', protect, admin, updateLesson);
router.delete('/:id', protect, admin, deleteLesson);

module.exports = router;
