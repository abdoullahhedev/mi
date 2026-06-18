const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { admin } = require('../middleware/auth');
const {
  getAllCourses,
  getCoursesByLanguage,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getMyCourses,
  getPopularCourses,
  getRecommendedCourses
} = require('../controllers/courseController');

// Public routes
router.get('/', optionalAuth, getAllCourses);
router.get('/language/:languageCode', optionalAuth, getCoursesByLanguage);
router.get('/:id', optionalAuth, getCourse);
router.get('/popular', optionalAuth, getPopularCourses);

// Protected routes
router.post('/:id/enroll', protect, enrollInCourse);
router.get('/my-courses', protect, getMyCourses);
router.get('/recommended', protect, getRecommendedCourses);

// Admin routes
router.post('/', protect, admin, createCourse);
router.put('/:id', protect, admin, updateCourse);
router.delete('/:id', protect, admin, deleteCourse);

module.exports = router;
