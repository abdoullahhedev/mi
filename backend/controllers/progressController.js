const User = require('../models/User');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Exercise = require('../models/Exercise');
const Progress = require('../models/Progress');
const Achievement = require('../models/Achievement');

// @desc    Get user's overall progress
// @route   GET /api/progress
// @access  Private
const getOverallProgress = async (req, res) => {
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
    
    // Calculate overall statistics
    const totalCourses = user.courses.length;
    const totalLessons = user.courses.reduce((sum, course) => {
      return sum + (course.course?.lessons?.length || 0);
    }, 0);
    
    const completedLessons = user.courses.reduce((sum, course) => {
      return sum + course.completedLessons.length;
    }, 0);
    
    const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    
    // Get progress statistics
    const progressStats = await Progress.getStatistics(req.user.id);
    
    // Get XP for next level
    const xpForNextLevel = Math.floor(100 * Math.pow(1.5, user.level - 1));
    const xpInCurrentLevel = user.xp - (xpForNextLevel - Math.floor(100 * Math.pow(1.5, user.level - 2)) || 0);
    const levelProgress = Math.min(100, Math.max(0, (xpInCurrentLevel / xpForNextLevel) * 100));
    
    // Get exercises due for review
    const dueForReview = await Progress.getDueForReview(req.user.id);
    
    res.status(200).json({
      success: true,
      data: {
        xp: user.xp,
        level: user.level,
        xpForNextLevel,
        levelProgress,
        streak: user.streak,
        totalCourses,
        totalLessons,
        completedLessons,
        overallProgress,
        dailyGoal: user.dailyGoal,
        achievements: user.achievements.length,
        exercisesDueForReview: dueForReview.length,
        progressStats
      }
    });
  } catch (error) {
    console.error('Get overall progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get progress for specific course
// @route   GET /api/progress/course/:courseId
// @access  Private
const getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    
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
    
    const courseProgress = user.courses.find(c => c.course._id.toString() === courseId);
    
    if (!courseProgress) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not enrolled'
      });
    }
    
    const course = courseProgress.course;
    const totalLessons = course.lessons.length;
    const completedLessons = courseProgress.completedLessons.length;
    const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    
    // Get lesson progress details
    const lessons = await Lesson.find({ course: courseId })
      .sort({ order: 1 });
    
    const lessonsWithStatus = lessons.map(lesson => {
      const isCompleted = courseProgress.completedLessons.some(l => l.toString() === lesson._id.toString());
      const isCurrent = courseProgress.currentLesson?.toString() === lesson._id.toString();
      
      return {
        ...lesson.toObject(),
        isCompleted,
        isCurrent
      };
    });
    
    res.status(200).json({
      success: true,
      data: {
        course: {
          ...course.toObject(),
          progress,
          completedLessons,
          totalLessons
        },
        lessons: lessonsWithStatus
      }
    });
  } catch (error) {
    console.error('Get course progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get progress for specific lesson
// @route   GET /api/progress/lesson/:lessonId
// @access  Private
const getLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    
    const lesson = await Lesson.findById(lessonId).populate('exercises');
    
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Get user's progress for this lesson
    const progressRecords = await Progress.find({
      user: req.user.id,
      lesson: lessonId
    });
    
    // Get exercises with progress
    const exercisesWithProgress = lesson.exercises.map(exercise => {
      const progress = progressRecords.find(p => p.exercise.toString() === exercise._id.toString());
      
      return {
        ...exercise.toObject(),
        userProgress: progress ? {
          isMastered: progress.isMastered,
          accuracyRate: progress.accuracyRate,
          totalAttempts: progress.totalAttempts,
          correctAttempts: progress.correctAttempts,
          bestTime: progress.bestTime,
          currentStreak: progress.currentStreak,
          bestStreak: progress.bestStreak
        } : null
      };
    });
    
    // Calculate lesson statistics
    const totalExercises = exercisesWithProgress.length;
    const masteredExercises = exercisesWithProgress.filter(e => e.userProgress?.isMastered).length;
    const lessonProgress = totalExercises > 0 ? Math.round((masteredExercises / totalExercises) * 100) : 0;
    
    // Calculate average accuracy
    const totalAttempts = exercisesWithProgress.reduce((sum, e) => {
      return sum + (e.userProgress?.totalAttempts || 0);
    }, 0);
    const correctAttempts = exercisesWithProgress.reduce((sum, e) => {
      return sum + (e.userProgress?.correctAttempts || 0);
    }, 0);
    const averageAccuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
    
    res.status(200).json({
      success: true,
      data: {
        lesson: lesson.toObject(),
        exercises: exercisesWithProgress,
        statistics: {
          totalExercises,
          masteredExercises,
          lessonProgress,
          averageAccuracy,
          totalAttempts,
          correctAttempts
        }
      }
    });
  } catch (error) {
    console.error('Get lesson progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's progress over time
// @route   GET /api/progress/history
// @access  Private
const getProgressHistory = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get progress records from the last N days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    const progressRecords = await Progress.find({
      user: req.user.id,
      'attempts.timestamp': { $gte: startDate }
    });
    
    // Group by date
    const dailyProgress = [];
    const dateMap = new Map();
    
    progressRecords.forEach(record => {
      record.attempts.forEach(attempt => {
        const date = new Date(attempt.timestamp);
        date.setHours(0, 0, 0, 0);
        const dateKey = date.toISOString();
        
        if (!dateMap.has(dateKey)) {
          dateMap.set(dateKey, {
            date,
            totalAttempts: 0,
            correctAttempts: 0,
            xpEarned: 0
          });
        }
        
        const dayData = dateMap.get(dateKey);
        dayData.totalAttempts += 1;
        if (attempt.isCorrect) {
          dayData.correctAttempts += 1;
        }
      });
    });
    
    // Convert map to array and sort by date
    const sortedProgress = Array.from(dateMap.values())
      .sort((a, b) => a.date - b.date);
    
    // Fill in missing days
    const allDays = [];
    const currentDate = new Date(startDate);
    while (currentDate <= new Date()) {
      const dateKey = new Date(currentDate).toISOString().split('T')[0];
      const existingDay = sortedProgress.find(d => 
        d.date.toISOString().split('T')[0] === dateKey
      );
      
      allDays.push(existingDay || {
        date: new Date(currentDate),
        totalAttempts: 0,
        correctAttempts: 0,
        xpEarned: 0
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    res.status(200).json({
      success: true,
      data: {
        days: parseInt(days),
        history: allDays
      }
    });
  } catch (error) {
    console.error('Get progress history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's exercise history
// @route   GET /api/progress/exercises
// @access  Private
const getExerciseHistory = async (req, res) => {
  try {
    const { limit = 50, page = 1, type, difficulty } = req.query;
    
    const query = { user: req.user.id };
    
    if (type) query['exercise.type'] = type;
    if (difficulty) query['exercise.difficulty'] = parseInt(difficulty);
    
    const progressRecords = await Progress.find(query)
      .populate('exercise')
      .populate('lesson')
      .populate('course')
      .sort({ lastPracticed: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await Progress.countDocuments(query);
    
    const history = progressRecords.map(record => ({
      exercise: record.exercise,
      lesson: record.lesson,
      course: record.course,
      attempts: record.attempts.length,
      correctAttempts: record.correctAttempts,
      accuracyRate: record.accuracyRate,
      isMastered: record.isMastered,
      lastPracticed: record.lastPracticed
    }));
    
    res.status(200).json({
      success: true,
      data: history,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get exercise history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Reset lesson progress (for re-practicing)
// @route   POST /api/progress/lesson/:lessonId/reset
// @access  Private
const resetLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Delete all progress for this lesson
    await Progress.deleteMany({
      user: req.user.id,
      lesson: lessonId
    });
    
    // Remove from completed lessons
    const user = await User.findById(req.user.id);
    const courseProgress = user.courses.find(c => 
      c.course.toString() === lesson.course.toString()
    );
    
    if (courseProgress) {
      courseProgress.completedLessons = courseProgress.completedLessons.filter(
        l => l.toString() !== lessonId
      );
      
      // Recalculate progress
      const totalLessons = lesson.course.lessons.length;
      const completedLessons = courseProgress.completedLessons.length;
      courseProgress.progress = totalLessons > 0 
        ? Math.round((completedLessons / totalLessons) * 100) 
        : 0;
      
      await user.save();
    }
    
    res.status(200).json({
      success: true,
      message: 'Lesson progress reset successfully'
    });
  } catch (error) {
    console.error('Reset lesson progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getOverallProgress,
  getCourseProgress,
  getLessonProgress,
  getProgressHistory,
  getExerciseHistory,
  resetLessonProgress
};
