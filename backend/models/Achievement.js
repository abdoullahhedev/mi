const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide an achievement name'],
    unique: true,
    trim: true,
    maxlength: [50, 'Achievement name cannot exceed 50 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide an achievement description'],
    maxlength: [200, 'Achievement description cannot exceed 200 characters']
  },
  icon: {
    type: String,
    default: '/achievements/default.png'
  },
  category: {
    type: String,
    enum: ['streak', 'xp', 'lessons', 'courses', 'social', 'speed', 'accuracy', 'special'],
    default: 'special'
  },
  // Conditions to unlock this achievement
  conditions: {
    // Streak-based achievements
    streakDays: {
      type: Number,
      default: 0
    },
    // XP-based achievements
    totalXP: {
      type: Number,
      default: 0
    },
    level: {
      type: Number,
      default: 0
    },
    // Lesson-based achievements
    lessonsCompleted: {
      type: Number,
      default: 0
    },
    coursesCompleted: {
      type: Number,
      default: 0
    },
    // Exercise-based achievements
    exercisesCompleted: {
      type: Number,
      default: 0
    },
    correctAnswers: {
      type: Number,
      default: 0
    },
    perfectLessons: {
      type: Number,
      default: 0
    },
    // Speed achievements
    fastAnswers: {
      type: Number,
      default: 0
    },
    // Accuracy achievements
    accuracyRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    // Social achievements
    friendsAdded: {
      type: Number,
      default: 0
    },
    // Time-based achievements
    daysActive: {
      type: Number,
      default: 0
    }
  },
  // Reward for unlocking
  reward: {
    xp: {
      type: Number,
      default: 0
    },
    badge: {
      type: String
    }
  },
  // Rarity
  rarity: {
    type: String,
    enum: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  // Points value for leaderboards
  points: {
    type: Number,
    default: 10
  },
  // Whether this achievement is hidden until unlocked
  isHidden: {
    type: Boolean,
    default: false
  },
  // Order for display
  order: {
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
achievementSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to check if user has unlocked this achievement
achievementSchema.methods.isUnlockedBy = async function(user) {
  const conditions = this.conditions;
  
  // Check streak conditions
  if (conditions.streakDays > 0 && user.streak.longest < conditions.streakDays) {
    return false;
  }
  
  // Check XP conditions
  if (conditions.totalXP > 0 && user.xp < conditions.totalXP) {
    return false;
  }
  
  // Check level conditions
  if (conditions.level > 0 && user.level < conditions.level) {
    return false;
  }
  
  // Check lessons completed
  if (conditions.lessonsCompleted > 0) {
    const totalLessons = user.courses.reduce((sum, course) => {
      return sum + course.completedLessons.length;
    }, 0);
    if (totalLessons < conditions.lessonsCompleted) {
      return false;
    }
  }
  
  // Check courses completed
  if (conditions.coursesCompleted > 0) {
    const completedCourses = user.courses.filter(course => {
      // Course is completed if all lessons are completed
      return course.completedLessons.length >= course.course.lessons.length;
    }).length;
    if (completedCourses < conditions.coursesCompleted) {
      return false;
    }
  }
  
  // Check exercises completed (this would need to be tracked separately)
  if (conditions.exercisesCompleted > 0) {
    // This would require tracking exercise completions
    // For now, we'll skip this check
  }
  
  // Check accuracy rate
  if (conditions.accuracyRate > 0) {
    // This would require tracking accuracy
    // For now, we'll skip this check
  }
  
  return true;
};

// Static method to get achievements by category
achievementSchema.statics.getByCategory = async function(category) {
  return this.find({ category })
    .sort('order');
};

// Static method to get all achievements sorted by rarity and points
achievementSchema.statics.getAllSorted = async function() {
  const rarityOrder = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
  
  return this.find()
    .sort({
      rarity: -1,
      points: -1,
      order: 1
    })
    .then(achievements => {
      return achievements.sort((a, b) => {
        const aRarity = rarityOrder[a.rarity] || 0;
        const bRarity = rarityOrder[b.rarity] || 0;
        
        if (aRarity !== bRarity) {
          return bRarity - aRarity;
        }
        return b.points - a.points || a.order - b.order;
      });
    });
};

module.exports = mongoose.model('Achievement', achievementSchema);