const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const User = require('../models/User');
const Progress = require('../models/Progress');

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
const getAllCourses = async (req, res) => {
  try {
    const { language, category, difficulty, search, limit = 20, page = 1 } = req.query;
    
    const query = { isPublished: true };
    
    if (language) query['language.code'] = language;
    if (category) query.category = category;
    if (difficulty) query.difficulty = parseInt(difficulty);
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { 'language.name': new RegExp(search, 'i') }
      ];
    }
    
    const courses = await Course.find(query)
      .populate('lessons')
      .sort({ order: 1, title: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await Course.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: courses,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get all courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get courses by language
// @route   GET /api/courses/language/:languageCode
// @access  Public
const getCoursesByLanguage = async (req, res) => {
  try {
    const { languageCode } = req.params;
    
    const courses = await Course.find({
      'language.code': languageCode,
      isPublished: true
    })
      .populate('lessons')
      .sort({ order: 1, title: 1 });
    
    res.status(200).json({
      success: true,
      data: courses
    });
  } catch (error) {
    console.error('Get courses by language error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get single course
// @route   GET /api/courses/:id
// @access  Public
const getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate({
        path: 'lessons',
        options: { sort: { order: 1 } }
      });
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // If user is authenticated, get their progress
    let userProgress = null;
    if (req.user) {
      const user = await User.findById(req.user.id);
      const courseProgress = user.courses.find(c => c.course.toString() === course._id.toString());
      
      if (courseProgress) {
        userProgress = {
          progress: courseProgress.progress,
          completedLessons: courseProgress.completedLessons,
          currentLesson: courseProgress.currentLesson
        };
      }
    }
    
    res.status(200).json({
      success: true,
      data: course,
      userProgress
    });
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Create course
// @route   POST /api/courses
// @access  Private/Admin
const createCourse = async (req, res) => {
  try {
    const { title, description, language, fromLanguage, category, difficulty, image, color, skills, estimatedHours } = req.body;
    
    const course = await Course.create({
      title,
      description,
      language: {
        code: language.code,
        name: language.name
      },
      fromLanguage: {
        code: fromLanguage?.code || 'en',
        name: fromLanguage?.name || 'English'
      },
      category: category || 'beginner',
      difficulty: difficulty || 1,
      image: image || '/courses/default.png',
      color: color || '#4CAF50',
      skills: skills || [],
      estimatedHours: estimatedHours || 0,
      createdBy: req.user.id
    });
    
    res.status(201).json({
      success: true,
      data: course
    });
  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Private/Admin
const updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Check if user is owner or admin
    if (course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this course'
      });
    }
    
    const updates = req.body;
    Object.assign(course, updates);
    await course.save();
    
    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Private/Admin
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Check if user is owner or admin
    if (course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this course'
      });
    }
    
    await course.remove();
    
    // Also delete all lessons in this course
    await Lesson.deleteMany({ course: req.params.id });
    
    res.status(200).json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Enroll in course
// @route   POST /api/courses/:id/enroll
// @access  Private
const enrollInCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    // Check if already enrolled
    const existingCourse = user.courses.find(c => c.course.toString() === course._id.toString());
    if (existingCourse) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }
    
    // Add course to user
    user.courses.push({
      course: course._id,
      progress: 0
    });
    
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Successfully enrolled in course',
      data: course
    });
  } catch (error) {
    console.error('Enroll in course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's enrolled courses
// @route   GET /api/courses/my-courses
// @access  Private
const getMyCourses = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'courses.course',
      populate: {
        path: 'lessons'
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Calculate progress for each course
    const coursesWithProgress = user.courses.map(courseData => {
      const course = courseData.course;
      const completedLessons = courseData.completedLessons.length;
      const totalLessons = course.lessons.length;
      const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      
      return {
        ...courseData.toObject(),
        course: {
          ...course.toObject(),
          progress,
          completedLessons,
          totalLessons
        }
      };
    });
    
    res.status(200).json({
      success: true,
      data: coursesWithProgress
    });
  } catch (error) {
    console.error('Get my courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get popular courses
// @route   GET /api/courses/popular
// @access  Public
const getPopularCourses = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    // In production, this would be based on actual enrollment numbers
    const courses = await Course.find({ isPublished: true })
      .sort({ createdAt: -1 }) // For now, sort by recent
      .limit(parseInt(limit))
      .populate('lessons');
    
    res.status(200).json({
      success: true,
      data: courses
    });
  } catch (error) {
    console.error('Get popular courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get recommended courses for user
// @route   GET /api/courses/recommended
// @access  Private
const getRecommendedCourses = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get courses for user's learning language
    const languageCourses = await Course.find({
      'language.code': user.learningLanguage,
      isPublished: true
    })
      .populate('lessons')
      .sort({ order: 1 });
    
    // Get courses that user hasn't enrolled in yet
    const enrolledCourseIds = user.courses.map(c => c.course.toString());
    const recommendedCourses = languageCourses.filter(course => 
      !enrolledCourseIds.includes(course._id.toString())
    );
    
    res.status(200).json({
      success: true,
      data: recommendedCourses
    });
  } catch (error) {
    console.error('Get recommended courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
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
};
