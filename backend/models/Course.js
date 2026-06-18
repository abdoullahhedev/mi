const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a course title'],
    trim: true,
    maxlength: [100, 'Course title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a course description'],
    maxlength: [500, 'Course description cannot exceed 500 characters']
  },
  language: {
    code: {
      type: String,
      required: true,
      length: 2
    },
    name: {
      type: String,
      required: true
    },
    flag: {
      type: String,
      default: function() { return `/flags/${this.language.code}.png`; }
    }
  },
  fromLanguage: {
    code: {
      type: String,
      required: true,
      length: 2,
      default: 'en'
    },
    name: {
      type: String,
      required: true,
      default: 'English'
    }
  },
  category: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'travel', 'business', 'exam_prep'],
    default: 'beginner'
  },
  difficulty: {
    type: Number,
    min: 1,
    max: 5,
    default: 1
  },
  image: {
    type: String,
    default: '/courses/default.png'
  },
  color: {
    type: String,
    default: '#4CAF50'
  },
  lessons: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson'
  }],
  skills: [{
    type: String,
    trim: true
  }],
  estimatedHours: {
    type: Number,
    default: 0
  },
  totalXP: {
    type: Number,
    default: 0
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  order: {
    type: Number,
    default: 0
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
courseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for progress percentage (based on lessons)
courseSchema.virtual('completionPercentage').get(function() {
  if (this.lessons.length === 0) return 0;
  
  const completedLessons = this.lessons.filter(lesson => lesson.completed);
  return (completedLessons.length / this.lessons.length) * 100;
});

// Static method to get courses by language
courseSchema.statics.getByLanguage = async function(languageCode) {
  return this.find({ 'language.code': languageCode })
    .sort('order')
    .populate('lessons');
};

// Static method to get popular courses
courseSchema.statics.getPopular = async function(limit = 10) {
  return this.find({ isPublished: true })
    .sort({ students: -1 })
    .limit(limit)
    .populate('lessons');
};

module.exports = mongoose.model('Course', courseSchema);