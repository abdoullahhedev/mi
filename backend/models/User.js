const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Please provide a username'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [20, 'Username cannot exceed 20 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  profile: {
    displayName: {
      type: String,
      default: function() { return this.username; }
    },
    bio: {
      type: String,
      maxlength: 200
    },
    avatar: {
      type: String,
      default: '/avatars/default.png'
    },
    language: {
      type: String,
      default: 'en'
    },
    country: {
      type: String
    }
  },
  // Gamification fields
  xp: {
    type: Number,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  streak: {
    current: {
      type: Number,
      default: 0
    },
    longest: {
      type: Number,
      default: 0
    },
    lastActivity: {
      type: Date
    }
  },
  achievements: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Achievement'
  }],
  // Learning preferences
  learningLanguage: {
    type: String,
    required: [true, 'Please select a language to learn'],
    default: 'es'
  },
  nativeLanguage: {
    type: String,
    default: 'en'
  },
  dailyGoal: {
    type: Number,
    default: 10, // XP per day
    min: 5,
    max: 100
  },
  // Social features
  friends: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  friendRequests: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Progress tracking
  courses: [{
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course'
    },
    progress: {
      type: Number,
      default: 0
    },
    completedLessons: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson'
    }],
    currentLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson'
    }
  }],
  // Settings
  settings: {
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    },
    privacy: {
      profileVisible: {
        type: Boolean,
        default: true
      },
      showProgress: {
        type: Boolean,
        default: true
      }
    }
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Update timestamps
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual for XP needed for next level
userSchema.virtual('xpForNextLevel').get(function() {
  return Math.floor(100 * Math.pow(1.5, this.level - 1));
});

// Virtual for level progress percentage
userSchema.virtual('levelProgress').get(function() {
  const xpForNextLevel = this.xpForNextLevel;
  const xpInCurrentLevel = this.xp - (xpForNextLevel - Math.floor(100 * Math.pow(1.5, this.level - 2)) || 0);
  return Math.min(100, Math.max(0, (xpInCurrentLevel / xpForNextLevel) * 100));
});

// Method to add XP and handle level up
userSchema.methods.addXP = async function(amount) {
  this.xp += amount;
  
  // Check for level up
  while (this.xp >= this.xpForNextLevel) {
    this.level += 1;
  }
  
  // Update streak
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (this.streak.lastActivity) {
    const lastActivity = new Date(this.streak.lastActivity);
    lastActivity.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((today - lastActivity) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      this.streak.current += 1;
      if (this.streak.current > this.streak.longest) {
        this.streak.longest = this.streak.current;
      }
    } else if (diffDays > 1) {
      this.streak.current = 1;
    }
  } else {
    this.streak.current = 1;
  }
  
  this.streak.lastActivity = new Date();
  
  await this.save();
  return this;
};

module.exports = mongoose.model('User', userSchema);