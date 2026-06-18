const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a lesson title'],
    trim: true,
    maxlength: [100, 'Lesson title cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [300, 'Lesson description cannot exceed 300 characters']
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  order: {
    type: Number,
    required: true,
    default: 0
  },
  exercises: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exercise'
  }],
  skills: [{
    type: String,
    trim: true
  }],
  estimatedMinutes: {
    type: Number,
    default: 5
  },
  xpReward: {
    type: Number,
    default: 10
  },
  difficulty: {
    type: Number,
    min: 1,
    max: 5,
    default: 1
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  unlockConditions: {
    completePrevious: {
      type: Boolean,
      default: true
    },
    minXP: {
      type: Number,
      default: 0
    },
    minLevel: {
      type: Number,
      default: 1
    }
  },
  image: {
    type: String
  },
  audio: {
    type: String
  },
  grammarNotes: {
    type: String,
    maxlength: 1000
  },
  vocabulary: [{
    word: {
      type: String,
      required: true
    },
    translation: {
      type: String,
      required: true
    },
    partOfSpeech: {
      type: String,
      enum: ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection']
    },
    gender: {
      type: String,
      enum: ['masculine', 'feminine', 'neuter', 'none']
    },
    audio: {
      type: String
    },
    example: {
      type: String
    },
    exampleTranslation: {
      type: String
    }
  }],
  culturalNotes: {
    type: String,
    maxlength: 500
  },
  tips: [{
    type: String,
    maxlength: 200
  }],
  isPublished: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
lessonSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for completion status
lessonSchema.virtual('isCompleted').get(function() {
  // This would be determined by user progress, not lesson itself
  return false;
});

// Method to check if user can access this lesson
lessonSchema.methods.canAccess = async function(user) {
  if (!this.isLocked) return true;
  
  if (this.unlockConditions.completePrevious) {
    // Check if user has completed previous lesson in this course
    const Lesson = mongoose.model('Lesson');
    const previousLesson = await Lesson.findOne({
      course: this.course,
      order: { $lt: this.order }
    }).sort({ order: -1 });
    
    if (previousLesson) {
      const userCourse = user.courses.find(c => c.course.toString() === this.course.toString());
      if (!userCourse || !userCourse.completedLessons.includes(previousLesson._id)) {
        return false;
      }
    }
  }
  
  if (this.unlockConditions.minXP > 0 && user.xp < this.unlockConditions.minXP) {
    return false;
  }
  
  if (this.unlockConditions.minLevel > 0 && user.level < this.unlockConditions.minLevel) {
    return false;
  }
  
  return true;
};

// Static method to get lessons by course
lessonSchema.statics.getByCourse = async function(courseId) {
  return this.find({ course: courseId })
    .sort('order')
    .populate('exercises');
};

module.exports = mongoose.model('Lesson', lessonSchema);