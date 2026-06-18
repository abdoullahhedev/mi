const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Exercise = require('../models/Exercise');
const User = require('../models/User');
const Progress = require('../models/Progress');

// @desc    Get all lessons for a course
// @route   GET /api/courses/:courseId/lessons
// @access  Public
const getLessonsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    const lessons = await Lesson.find({ course: courseId })
      .populate('exercises')
      .sort({ order: 1 });
    
    // If user is authenticated, get their progress
    let userProgress = null;
    if (req.user) {
      const user = await User.findById(req.user.id);
      const courseProgress = user.courses.find(c => c.course.toString() === courseId);
      
      if (courseProgress) {
        userProgress = {
          completedLessons: courseProgress.completedLessons,
          currentLesson: courseProgress.currentLesson
        };
      }
    }
    
    // Add locked status and accessibility for each lesson
    const lessonsWithStatus = lessons.map(lesson => {
      const isLocked = lesson.isLocked;
      let isAccessible = !isLocked;
      let isCompleted = false;
      
      if (userProgress) {
        isCompleted = userProgress.completedLessons.some(l => l.toString() === lesson._id.toString());
        
        if (isLocked && lesson.unlockConditions.completePrevious) {
          // Check if previous lesson is completed
          const lessonIndex = lessons.findIndex(l => l._id.toString() === lesson._id.toString());
          if (lessonIndex > 0) {
            const previousLesson = lessons[lessonIndex - 1];
            isAccessible = userProgress.completedLessons.some(l => l.toString() === previousLesson._id.toString());
          } else {
            // First lesson should be accessible
            isAccessible = true;
          }
        }
      }
      
      return {
        ...lesson.toObject(),
        isLocked,
        isAccessible,
        isCompleted
      };
    });
    
    res.status(200).json({
      success: true,
      data: lessonsWithStatus,
      userProgress
    });
  } catch (error) {
    console.error('Get lessons by course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get single lesson
// @route   GET /api/lessons/:id
// @access  Public
const getLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id)
      .populate('exercises')
      .populate('course');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Check if user can access this lesson
    let isAccessible = true;
    let isCompleted = false;
    let userProgress = null;
    
    if (req.user) {
      const user = await User.findById(req.user.id);
      const courseProgress = user.courses.find(c => c.course.toString() === lesson.course._id.toString());
      
      if (courseProgress) {
        isCompleted = courseProgress.completedLessons.some(l => l.toString() === lesson._id.toString());
        userProgress = {
          completedLessons: courseProgress.completedLessons,
          currentLesson: courseProgress.currentLesson
        };
      }
      
      isAccessible = await lesson.canAccess(user);
    }
    
    res.status(200).json({
      success: true,
      data: lesson,
      isAccessible,
      isCompleted,
      userProgress
    });
  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Create lesson
// @route   POST /api/courses/:courseId/lessons
// @access  Private/Admin
const createLesson = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, order, exercises, skills, estimatedMinutes, xpReward, 
            difficulty, isLocked, unlockConditions, image, audio, grammarNotes, 
            vocabulary, culturalNotes, tips } = req.body;
    
    const course = await Course.findById(courseId);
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
        message: 'Not authorized to create lessons for this course'
      });
    }
    
    const lesson = await Lesson.create({
      title,
      description,
      course: courseId,
      order: order || 0,
      exercises: exercises || [],
      skills: skills || [],
      estimatedMinutes: estimatedMinutes || 5,
      xpReward: xpReward || 10,
      difficulty: difficulty || 1,
      isLocked: isLocked || false,
      unlockConditions: unlockConditions || { completePrevious: true },
      image: image || null,
      audio: audio || null,
      grammarNotes: grammarNotes || null,
      vocabulary: vocabulary || [],
      culturalNotes: culturalNotes || null,
      tips: tips || [],
      createdBy: req.user.id
    });
    
    // Add lesson to course
    course.lessons.push(lesson._id);
    await course.save();
    
    res.status(201).json({
      success: true,
      data: lesson
    });
  } catch (error) {
    console.error('Create lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update lesson
// @route   PUT /api/lessons/:id
// @access  Private/Admin
const updateLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Check if user is owner or admin
    if (lesson.course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this lesson'
      });
    }
    
    const updates = req.body;
    Object.assign(lesson, updates);
    await lesson.save();
    
    res.status(200).json({
      success: true,
      data: lesson
    });
  } catch (error) {
    console.error('Update lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete lesson
// @route   DELETE /api/lessons/:id
// @access  Private/Admin
const deleteLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Check if user is owner or admin
    if (lesson.course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this lesson'
      });
    }
    
    // Remove lesson from course
    const course = await Course.findById(lesson.course._id);
    course.lessons = course.lessons.filter(l => l.toString() !== lesson._id.toString());
    await course.save();
    
    // Delete all exercises in this lesson
    await Exercise.deleteMany({ lesson: req.params.id });
    
    // Delete all progress records for this lesson
    await Progress.deleteMany({ lesson: req.params.id });
    
    await lesson.remove();
    
    res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully'
    });
  } catch (error) {
    console.error('Delete lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Mark lesson as completed
// @route   POST /api/lessons/:id/complete
// @access  Private
const completeLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    // Check if user is enrolled in the course
    const courseProgress = user.courses.find(c => c.course.toString() === lesson.course._id.toString());
    if (!courseProgress) {
      return res.status(400).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }
    
    // Check if lesson is already completed
    const alreadyCompleted = courseProgress.completedLessons.some(l => l.toString() === lesson._id.toString());
    if (alreadyCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Lesson already completed'
      });
    }
    
    // Add lesson to completed lessons
    courseProgress.completedLessons.push(lesson._id);
    
    // Update progress percentage
    const totalLessons = lesson.course.lessons.length;
    const completedLessons = courseProgress.completedLessons.length;
    courseProgress.progress = Math.round((completedLessons / totalLessons) * 100);
    
    // Set next lesson as current if available
    const lessons = await Lesson.find({ course: lesson.course._id }).sort({ order: 1 });
    const currentIndex = lessons.findIndex(l => l._id.toString() === lesson._id.toString());
    if (currentIndex < lessons.length - 1) {
      courseProgress.currentLesson = lessons[currentIndex + 1]._id;
    }
    
    await user.save();
    
    // Add XP to user
    await user.addXP(lesson.xpReward);
    
    res.status(200).json({
      success: true,
      message: 'Lesson marked as completed',
      xpEarned: lesson.xpReward,
      newXP: user.xp,
      newLevel: user.level
    });
  } catch (error) {
    console.error('Complete lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Start lesson (set as current)
// @route   POST /api/lessons/:id/start
// @access  Private
const startLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    // Check if user is enrolled in the course
    const courseProgress = user.courses.find(c => c.course.toString() === lesson.course._id.toString());
    if (!courseProgress) {
      return res.status(400).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }
    
    // Set as current lesson
    courseProgress.currentLesson = lesson._id;
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Lesson started',
      data: lesson
    });
  } catch (error) {
    console.error('Start lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get lesson exercises
// @route   GET /api/lessons/:id/exercises
// @access  Public
const getLessonExercises = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('exercises');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Get exercises with user progress if authenticated
    let exercisesWithProgress = [];
    
    if (req.user) {
      const progressRecords = await Progress.find({
        user: req.user.id,
        lesson: lesson._id
      });
      
      exercisesWithProgress = lesson.exercises.map(exercise => {
        const progress = progressRecords.find(p => p.exercise.toString() === exercise._id.toString());
        
        return {
          ...exercise.toObject(),
          userProgress: progress ? {
            isMastered: progress.isMastered,
            accuracyRate: progress.accuracyRate,
            totalAttempts: progress.totalAttempts,
            correctAttempts: progress.correctAttempts
          } : null
        };
      });
    } else {
      exercisesWithProgress = lesson.exercises;
    }
    
    res.status(200).json({
      success: true,
      data: exercisesWithProgress
    });
  } catch (error) {
    console.error('Get lesson exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getLessonsByCourse,
  getLesson,
  createLesson,
  updateLesson,
  deleteLesson,
  completeLesson,
  startLesson,
  getLessonExercises
};
