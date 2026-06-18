const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: [
      'translation',      // Translate from target to native language
      'reverse_translation', // Translate from native to target language
      'multiple_choice',  // Choose correct answer from options
      'listening',        // Listen and type what you hear
      'speaking',        // Speak the phrase
      'matching',        // Match words to translations
      'fill_blank',      // Fill in the blank
      'reorder',         // Reorder words to form correct sentence
      'true_false',      // True or false questions
      'dictation'        // Write what you hear
    ]
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true
  },
  // Common fields for all exercise types
  prompt: {
    text: {
      type: String,
      required: true
    },
    audio: {
      type: String
    },
    image: {
      type: String
    }
  },
  correctAnswer: {
    type: String,
    required: true
  },
  // For multiple choice
  options: [{
    text: {
      type: String,
      required: true
    },
    audio: {
      type: String
    },
    image: {
      type: String
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  }],
  // For matching exercises
  pairs: [{
    left: {
      type: String,
      required: true
    },
    right: {
      type: String,
      required: true
    }
  }],
  // For fill in the blank
  blanks: [{
    position: {
      type: Number,
      required: true
    },
    correctAnswer: {
      type: String,
      required: true
    },
    options: [{
      type: String
    }]
  }],
  // For reorder exercises
  words: [{
    text: {
      type: String,
      required: true
    },
    order: {
      type: Number,
      required: true
    }
  }],
  // Additional content
  explanation: {
    text: {
      type: String,
      maxlength: 500
    },
    audio: {
      type: String
    }
  },
  hints: [{
    type: String,
    maxlength: 200
  }],
  difficulty: {
    type: Number,
    min: 1,
    max: 5,
    default: 1
  },
  xpReward: {
    type: Number,
    default: 5
  },
  timeLimit: {
    type: Number, // in seconds
    default: 30
  },
  order: {
    type: Number,
    default: 0
  },
  // For tracking user performance
  statistics: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    correctAttempts: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number,
      default: 0
    }
  },
  // Metadata
  skills: [{
    type: String,
    trim: true
  }],
  grammarPoints: [{
    type: String,
    trim: true
  }],
  vocabulary: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vocabulary'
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
exerciseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to check if answer is correct
exerciseSchema.methods.checkAnswer = function(userAnswer) {
  // Normalize both answers for comparison
  const normalize = (str) => {
    return str.toString()
      .toLowerCase()
      .trim()
      .replace(/[.,\/#!$%\^&\*;:{}=\_`~()]/g, '')
      .replace(/\s+/g, ' ');
  };
  
  const normalizedCorrect = normalize(this.correctAnswer);
  const normalizedUser = normalize(userAnswer);
  
  return normalizedCorrect === normalizedUser;
};

// Method to get exercise type specific data
exerciseSchema.methods.getExerciseData = function() {
  const data = {
    id: this._id,
    type: this.type,
    prompt: this.prompt,
    xpReward: this.xpReward,
    timeLimit: this.timeLimit,
    difficulty: this.difficulty
  };
  
  switch (this.type) {
    case 'multiple_choice':
      data.options = this.options.map(opt => ({
        text: opt.text,
        audio: opt.audio,
        image: opt.image
      }));
      break;
    case 'matching':
      data.pairs = this.pairs;
      break;
    case 'fill_blank':
      data.blanks = this.blanks.map(blank => ({
        position: blank.position,
        options: blank.options
      }));
      break;
    case 'reorder':
      data.words = this.words.map(word => word.text);
      break;
    case 'translation':
    case 'reverse_translation':
      data.sourceLanguage = this.lesson.course.language.code;
      data.targetLanguage = this.lesson.course.fromLanguage.code;
      break;
    case 'listening':
    case 'speaking':
    case 'dictation':
      data.audio = this.prompt.audio;
      break;
  }
  
  return data;
};

// Static method to get exercises by lesson
exerciseSchema.statics.getByLesson = async function(lessonId) {
  return this.find({ lesson: lessonId })
    .sort('order')
    .populate('lesson');
};

// Static method to get random exercises for practice
exerciseSchema.statics.getRandom = async function(limit = 10, filters = {}) {
  return this.aggregate([
    { $match: { ...filters, isPublished: true } },
    { $sample: { size: limit } }
  ]);
};

module.exports = mongoose.model('Exercise', exerciseSchema);