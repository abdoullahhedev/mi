const Exercise = require('../models/Exercise');
const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const User = require('../models/User');
const Progress = require('../models/Progress');
const Vocabulary = require('../models/Vocabulary');

// @desc    Get single exercise
// @route   GET /api/exercises/:id
// @access  Public
const getExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id)
      .populate('lesson')
      .populate('vocabulary');
    
    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }
    
    // Get user progress if authenticated
    let userProgress = null;
    if (req.user) {
      const progress = await Progress.findOne({
        user: req.user.id,
        exercise: exercise._id
      });
      
      if (progress) {
        userProgress = {
          isMastered: progress.isMastered,
          accuracyRate: progress.accuracyRate,
          totalAttempts: progress.totalAttempts,
          correctAttempts: progress.correctAttempts,
          bestTime: progress.bestTime,
          currentStreak: progress.currentStreak,
          bestStreak: progress.bestStreak
        };
      }
    }
    
    // Get exercise data with type-specific fields
    const exerciseData = exercise.getExerciseData();
    
    res.status(200).json({
      success: true,
      data: {
        ...exerciseData,
        vocabulary: exercise.vocabulary,
        explanation: exercise.explanation,
        hints: exercise.hints,
        skills: exercise.skills,
        grammarPoints: exercise.grammarPoints
      },
      userProgress
    });
  } catch (error) {
    console.error('Get exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Create exercise
// @route   POST /api/lessons/:lessonId/exercises
// @access  Private/Admin
const createExercise = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const exerciseData = req.body;
    
    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }
    
    // Check if user is owner or admin
    const course = await Course.findById(lesson.course);
    if (course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to create exercises for this lesson'
      });
    }
    
    const exercise = await Exercise.create({
      ...exerciseData,
      lesson: lessonId,
      createdBy: req.user.id
    });
    
    // Add exercise to lesson
    lesson.exercises.push(exercise._id);
    await lesson.save();
    
    res.status(201).json({
      success: true,
      data: exercise
    });
  } catch (error) {
    console.error('Create exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update exercise
// @route   PUT /api/exercises/:id
// @access  Private/Admin
const updateExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id).populate('lesson');
    
    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }
    
    // Check if user is owner or admin
    const course = await Course.findById(exercise.lesson.course);
    if (course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this exercise'
      });
    }
    
    const updates = req.body;
    Object.assign(exercise, updates);
    await exercise.save();
    
    res.status(200).json({
      success: true,
      data: exercise
    });
  } catch (error) {
    console.error('Update exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete exercise
// @route   DELETE /api/exercises/:id
// @access  Private/Admin
const deleteExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id).populate('lesson');
    
    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }
    
    // Check if user is owner or admin
    const course = await Course.findById(exercise.lesson.course);
    if (course.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this exercise'
      });
    }
    
    // Remove exercise from lesson
    const lesson = await Lesson.findById(exercise.lesson._id);
    lesson.exercises = lesson.exercises.filter(e => e.toString() !== exercise._id.toString());
    await lesson.save();
    
    // Delete all progress records for this exercise
    await Progress.deleteMany({ exercise: req.params.id });
    
    await exercise.remove();
    
    res.status(200).json({
      success: true,
      message: 'Exercise deleted successfully'
    });
  } catch (error) {
    console.error('Delete exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Submit exercise answer
// @route   POST /api/exercises/:id/submit
// @access  Private
const submitAnswer = async (req, res) => {
  try {
    const { answer, timeTaken = 0, hintsUsed = 0 } = req.body;
    const exercise = await Exercise.findById(req.params.id).populate('lesson');
    
    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    // Check if user is enrolled in the course
    const course = await Course.findById(exercise.lesson.course);
    const courseProgress = user.courses.find(c => c.course.toString() === course._id.toString());
    if (!courseProgress) {
      return res.status(400).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }
    
    // Check if answer is correct
    const isCorrect = exercise.checkAnswer(answer);
    
    // Find or create progress record
    let progress = await Progress.findOne({
      user: req.user.id,
      exercise: exercise._id,
      lesson: exercise.lesson._id,
      course: course._id
    });
    
    if (!progress) {
      progress = await Progress.create({
        user: req.user.id,
        exercise: exercise._id,
        lesson: exercise.lesson._id,
        course: course._id
      });
    }
    
    // Record attempt
    await progress.recordAttempt({
      answer,
      isCorrect,
      timeTaken,
      hintsUsed
    });
    
    // Update exercise statistics
    exercise.statistics.totalAttempts += 1;
    if (isCorrect) {
      exercise.statistics.correctAttempts += 1;
      exercise.statistics.averageTime = (
        (exercise.statistics.averageTime * (exercise.statistics.correctAttempts - 1)) + timeTaken
      ) / exercise.statistics.correctAttempts;
    }
    await exercise.save();
    
    // Award XP for correct answer
    let xpEarned = 0;
    if (isCorrect) {
      xpEarned = exercise.xpReward;
      await user.addXP(xpEarned);
    }
    
    res.status(200).json({
      success: true,
      isCorrect,
      correctAnswer: exercise.correctAnswer,
      explanation: exercise.explanation,
      xpEarned,
      newXP: user.xp,
      newLevel: user.level,
      progress: {
        isMastered: progress.isMastered,
        accuracyRate: progress.accuracyRate,
        currentStreak: progress.currentStreak,
        bestStreak: progress.bestStreak,
        totalAttempts: progress.totalAttempts,
        correctAttempts: progress.correctAttempts
      }
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get random exercises for practice
// @route   GET /api/exercises/practice
// @access  Private
const getPracticeExercises = async (req, res) => {
  try {
    const { limit = 10, type, difficulty, skills } = req.query;
    
    const user = await User.findById(req.user.id);
    
    // Build filter
    const filter = { isPublished: true };
    
    if (type) filter.type = type;
    if (difficulty) filter.difficulty = parseInt(difficulty);
    if (skills) filter.skills = { $in: skills.split(',') };
    
    // Get courses user is enrolled in
    const enrolledCourseIds = user.courses.map(c => c.course._id);
    
    // Get exercises from enrolled courses
    const exercises = await Exercise.aggregate([
      { $match: { ...filter, lesson: { $in: await Lesson.find({ course: { $in: enrolledCourseIds } }).select('_id') } } },
      { $sample: { size: parseInt(limit) } }
    ]);
    
    // If not enough exercises, get from all courses
    if (exercises.length < parseInt(limit)) {
      const additionalExercises = await Exercise.aggregate([
        { $match: { ...filter } },
        { $sample: { size: parseInt(limit) - exercises.length } }
      ]);
      exercises.push(...additionalExercises);
    }
    
    // Get user progress for these exercises
    const exerciseIds = exercises.map(e => e._id);
    const progressRecords = await Progress.find({
      user: req.user.id,
      exercise: { $in: exerciseIds }
    });
    
    const exercisesWithProgress = exercises.map(exercise => {
      const progress = progressRecords.find(p => p.exercise.toString() === exercise._id.toString());
      
      return {
        ...exercise,
        userProgress: progress ? {
          isMastered: progress.isMastered,
          accuracyRate: progress.accuracyRate,
          totalAttempts: progress.totalAttempts,
          correctAttempts: progress.correctAttempts
        } : null
      };
    });
    
    res.status(200).json({
      success: true,
      data: exercisesWithProgress
    });
  } catch (error) {
    console.error('Get practice exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get exercises due for review (spaced repetition)
// @route   GET /api/exercises/review
// @access  Private
const getReviewExercises = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const dueForReview = await Progress.getDueForReview(req.user.id);
    
    // Get exercise details for the due exercises
    const exerciseIds = dueForReview.map(p => p.exercise);
    const exercises = await Exercise.find({ _id: { $in: exerciseIds } })
      .populate('lesson')
      .populate('course');
    
    // Combine with progress data
    const exercisesWithProgress = exercises.map(exercise => {
      const progress = dueForReview.find(p => p.exercise.toString() === exercise._id.toString());
      
      return {
        ...exercise.toObject(),
        userProgress: progress ? {
          isMastered: progress.isMastered,
          accuracyRate: progress.accuracyRate,
          totalAttempts: progress.totalAttempts,
          correctAttempts: progress.correctAttempts,
          reviewPriority: progress.reviewPriority,
          nextReviewDate: progress.nextReviewDate
        } : null
      };
    });
    
    // Sort by review priority and next review date
    exercisesWithProgress.sort((a, b) => {
      const aPriority = a.userProgress?.reviewPriority || 0;
      const bPriority = b.userProgress?.reviewPriority || 0;
      const aDate = a.userProgress?.nextReviewDate || new Date();
      const bDate = b.userProgress?.nextReviewDate || new Date();
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }
      return aDate - bDate;
    });
    
    res.status(200).json({
      success: true,
      data: exercisesWithProgress.slice(0, parseInt(limit))
    });
  } catch (error) {
    console.error('Get review exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get exercise types
// @route   GET /api/exercises/types
// @access  Public
const getExerciseTypes = async (req, res) => {
  try {
    const types = [
      { value: 'translation', label: 'Translation', description: 'Translate from target to native language' },
      { value: 'reverse_translation', label: 'Reverse Translation', description: 'Translate from native to target language' },
      { value: 'multiple_choice', label: 'Multiple Choice', description: 'Choose the correct answer from options' },
      { value: 'listening', label: 'Listening', description: 'Listen and type what you hear' },
      { value: 'speaking', label: 'Speaking', description: 'Speak the phrase' },
      { value: 'matching', label: 'Matching', description: 'Match words to translations' },
      { value: 'fill_blank', label: 'Fill in the Blank', description: 'Fill in the missing word' },
      { value: 'reorder', label: 'Reorder', description: 'Reorder words to form correct sentence' },
      { value: 'true_false', label: 'True/False', description: 'Answer true or false questions' },
      { value: 'dictation', label: 'Dictation', description: 'Write what you hear' }
    ];
    
    res.status(200).json({
      success: true,
      data: types
    });
  } catch (error) {
    console.error('Get exercise types error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  submitAnswer,
  getPracticeExercises,
  getReviewExercises,
  getExerciseTypes
};
