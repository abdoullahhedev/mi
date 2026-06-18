const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  exercise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exercise',
    required: true
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  // Attempt information
  attempts: [{
    answer: {
      type: String
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    timeTaken: {
      type: Number, // in milliseconds
      default: 0
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    hintsUsed: {
      type: Number,
      default: 0
    }
  }],
  // Best performance
  bestTime: {
    type: Number, // in milliseconds
    default: 0
  },
  fastestCorrect: {
    type: Number, // in milliseconds
    default: 0
  },
  // Statistics
  totalAttempts: {
    type: Number,
    default: 0
  },
  correctAttempts: {
    type: Number,
    default: 0
  },
  incorrectAttempts: {
    type: Number,
    default: 0
  },
  // Current streak for this exercise
  currentStreak: {
    type: Number,
    default: 0
  },
  bestStreak: {
    type: Number,
    default: 0
  },
  // Accuracy rate
  accuracyRate: {
    type: Number,
    default: 0
  },
  // Whether this exercise has been mastered
  isMastered: {
    type: Boolean,
    default: false
  },
  // Mastery criteria
  masteryCriteria: {
    correctInRow: {
      type: Number,
      default: 3
    },
    totalCorrect: {
      type: Number,
      default: 5
    },
    accuracyThreshold: {
      type: Number,
      default: 80
    }
  },
  // Last practice date
  lastPracticed: {
    type: Date
  },
  // Next review date (for spaced repetition)
  nextReviewDate: {
    type: Date
  },
  // Spaced repetition interval
  repetitionInterval: {
    type: Number, // in days
    default: 1
  },
  // Priority for review (based on performance and time)
  reviewPriority: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Update timestamps
progressSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to record an attempt
progressSchema.methods.recordAttempt = async function(attemptData) {
  const attempt = {
    answer: attemptData.answer,
    isCorrect: attemptData.isCorrect,
    timeTaken: attemptData.timeTaken,
    hintsUsed: attemptData.hintsUsed || 0
  };
  
  this.attempts.push(attempt);
  this.totalAttempts += 1;
  
  if (attempt.isCorrect) {
    this.correctAttempts += 1;
    this.currentStreak += 1;
    
    if (this.currentStreak > this.bestStreak) {
      this.bestStreak = this.currentStreak;
    }
    
    if (attempt.timeTaken < this.fastestCorrect || this.fastestCorrect === 0) {
      this.fastestCorrect = attempt.timeTaken;
    }
    
    if (attempt.timeTaken < this.bestTime || this.bestTime === 0) {
      this.bestTime = attempt.timeTaken;
    }
    
    // Reset incorrect attempts on correct answer
    this.incorrectAttempts = 0;
  } else {
    this.incorrectAttempts += 1;
    this.currentStreak = 0;
  }
  
  // Update accuracy rate
  this.accuracyRate = this.totalAttempts > 0 
    ? Math.round((this.correctAttempts / this.totalAttempts) * 100) 
    : 0;
  
  // Check mastery
  this.checkMastery();
  
  // Update spaced repetition
  this.updateSpacedRepetition(attempt.isCorrect);
  
  this.lastPracticed = new Date();
  
  await this.save();
  return this;
};

// Method to check if exercise is mastered
progressSchema.methods.checkMastery = function() {
  const criteria = this.masteryCriteria;
  
  // Check if user has correct answers in a row
  const recentCorrect = this.attempts
    .slice(-criteria.correctInRow)
    .every(attempt => attempt.isCorrect);
  
  // Check total correct attempts
  const totalCorrect = this.correctAttempts >= criteria.totalCorrect;
  
  // Check accuracy threshold
  const accuracyOk = this.accuracyRate >= criteria.accuracyThreshold;
  
  this.isMastered = recentCorrect && totalCorrect && accuracyOk;
};

// Method to update spaced repetition schedule
progressSchema.methods.updateSpacedRepetition = function(wasCorrect) {
  // Simple spaced repetition algorithm
  if (wasCorrect) {
    // If correct, increase interval
    this.repetitionInterval = Math.min(30, this.repetitionInterval * 2);
    this.reviewPriority = Math.max(0, this.reviewPriority - 20);
  } else {
    // If incorrect, decrease interval and increase priority
    this.repetitionInterval = Math.max(1, Math.floor(this.repetitionInterval / 2));
    this.reviewPriority = Math.min(100, this.reviewPriority + 30);
  }
  
  // Set next review date
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + this.repetitionInterval);
  this.nextReviewDate = nextReview;
};

// Static method to get progress for user
progressSchema.statics.getByUser = async function(userId) {
  return this.find({ user: userId })
    .populate('exercise lesson course')
    .sort({ lastPracticed: -1 });
};

// Static method to get exercises due for review
progressSchema.statics.getDueForReview = async function(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return this.find({
    user: userId,
    nextReviewDate: { $lte: today },
    isMastered: false
  })
    .populate('exercise lesson course')
    .sort({ reviewPriority: -1, lastPracticed: 1 });
};

// Static method to get progress statistics for user
progressSchema.statics.getStatistics = async function(userId) {
  const progress = await this.find({ user: userId });
  
  const stats = {
    totalExercises: progress.length,
    masteredExercises: progress.filter(p => p.isMastered).length,
    totalAttempts: progress.reduce((sum, p) => sum + p.totalAttempts, 0),
    correctAttempts: progress.reduce((sum, p) => sum + p.correctAttempts, 0),
    overallAccuracy: 0,
    averageTime: 0,
    exercisesDueForReview: 0
  };
  
  if (stats.totalAttempts > 0) {
    stats.overallAccuracy = Math.round(
      (stats.correctAttempts / stats.totalAttempts) * 100
    );
  }
  
  if (progress.length > 0) {
    const totalTime = progress.reduce((sum, p) => {
      return sum + p.attempts.reduce((attemptSum, a) => attemptSum + a.timeTaken, 0);
    }, 0);
    const totalCorrect = progress.reduce((sum, p) => sum + p.correctAttempts, 0);
    
    if (totalCorrect > 0) {
      stats.averageTime = Math.round(totalTime / totalCorrect);
    }
  }
  
  // Get exercises due for review
  const dueForReview = await this.getDueForReview(userId);
  stats.exercisesDueForReview = dueForReview.length;
  
  return stats;
};

module.exports = mongoose.model('Progress', progressSchema);