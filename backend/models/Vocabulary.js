const mongoose = require('mongoose');

const vocabularySchema = new mongoose.Schema({
  word: {
    type: String,
    required: [true, 'Please provide a word'],
    trim: true,
    unique: true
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
    }
  },
  translations: [{
    language: {
      code: {
        type: String,
        required: true,
        length: 2
      },
      name: {
        type: String,
        required: true
      }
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
    }
  }],
  partOfSpeech: {
    type: String,
    enum: ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection'],
    required: true
  },
  gender: {
    type: String,
    enum: ['masculine', 'feminine', 'neuter', 'none'],
    default: 'none'
  },
  plural: {
    type: String
  },
  pastTense: {
    type: String
  },
  presentParticiple: {
    type: String
  },
  pastParticiple: {
    type: String
  },
  // Audio files
  audio: {
    native: {
      type: String
    },
    translations: [{
      languageCode: {
        type: String,
        length: 2
      },
      audio: {
        type: String
      }
    }]
  },
  // Examples
  examples: [{
    sentence: {
      type: String,
      required: true
    },
    translation: {
      type: String,
      required: true
    },
    audio: {
      type: String
    }
  }],
  // Frequency and difficulty
  frequency: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  difficulty: {
    type: Number,
    min: 1,
    max: 5,
    default: 1
  },
  // Categories and topics
  categories: [{
    type: String,
    trim: true
  }],
  topics: [{
    type: String,
    trim: true
  }],
  // Metadata
  isCommon: {
    type: Boolean,
    default: false
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  // Usage statistics
  usageCount: {
    type: Number,
    default: 0
  },
  // Related words
  relatedWords: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vocabulary'
  }],
  synonyms: [{
    type: String,
    trim: true
  }],
  antonyms: [{
    type: String,
    trim: true
  }],
  // Images
  images: [{
    url: {
      type: String
    },
    description: {
      type: String
    }
  }],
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
vocabularySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster searching
vocabularySchema.index({ word: 'text', 'translations.translation': 'text' });

// Static method to search vocabulary
vocabularySchema.statics.search = async function(query, languageCode = 'en') {
  return this.find({
    $or: [
      { word: new RegExp(query, 'i') },
      { 'translations': {
        $elemMatch: {
          'language.code': languageCode,
          translation: new RegExp(query, 'i')
        }
      }}
    ]
  })
    .limit(50);
};

// Static method to get vocabulary by category
vocabularySchema.statics.getByCategory = async function(category, languageCode = 'en') {
  return this.find({
    categories: category,
    'language.code': languageCode
  })
    .limit(100);
};

// Static method to get random words for practice
vocabularySchema.statics.getRandom = async function(limit = 20, filters = {}) {
  return this.aggregate([
    { $match: { ...filters } },
    { $sample: { size: limit } }
  ]);
};

// Method to get translation for specific language
vocabularySchema.methods.getTranslation = function(languageCode) {
  const translation = this.translations.find(t => t.language.code === languageCode);
  return translation ? translation.translation : null;
};

// Method to get all translations as object
vocabularySchema.methods.getAllTranslations = function() {
  const result = {};
  this.translations.forEach(t => {
    result[t.language.code] = {
      translation: t.translation,
      partOfSpeech: t.partOfSpeech,
      gender: t.gender
    };
  });
  return result;
};

module.exports = mongoose.model('Vocabulary', vocabularySchema);