require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import models
const User = require('../models/User');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Exercise = require('../models/Exercise');
const Achievement = require('../models/Achievement');
const Vocabulary = require('../models/Vocabulary');

// Connect to MongoDB
const connectDB = require('../config/db');

// Sample data
const sampleLanguages = [
  { code: 'es', name: 'Spanish', flag: '/flags/es.png' },
  { code: 'fr', name: 'French', flag: '/flags/fr.png' },
  { code: 'de', name: 'German', flag: '/flags/de.png' },
  { code: 'it', name: 'Italian', flag: '/flags/it.png' },
  { code: 'pt', name: 'Portuguese', flag: '/flags/pt.png' },
  { code: 'ja', name: 'Japanese', flag: '/flags/ja.png' },
  { code: 'ko', name: 'Korean', flag: '/flags/ko.png' },
  { code: 'zh', name: 'Chinese', flag: '/flags/zh.png' }
];

const sampleAchievements = [
  {
    name: 'First Steps',
    description: 'Complete your first lesson',
    icon: '/achievements/first-steps.png',
    category: 'lessons',
    conditions: { lessonsCompleted: 1 },
    reward: { xp: 20 },
    rarity: 'common',
    points: 10,
    order: 1
  },
  {
    name: 'Weekly Streak',
    description: 'Maintain a 7-day learning streak',
    icon: '/achievements/streak-7.png',
    category: 'streak',
    conditions: { streakDays: 7 },
    reward: { xp: 50 },
    rarity: 'uncommon',
    points: 25,
    order: 2
  },
  {
    name: 'Level Up',
    description: 'Reach level 5',
    icon: '/achievements/level-5.png',
    category: 'xp',
    conditions: { level: 5 },
    reward: { xp: 100 },
    rarity: 'uncommon',
    points: 30,
    order: 3
  },
  {
    name: 'Perfect Lesson',
    description: 'Complete a lesson with 100% accuracy',
    icon: '/achievements/perfect.png',
    category: 'accuracy',
    conditions: { perfectLessons: 1 },
    reward: { xp: 30 },
    rarity: 'rare',
    points: 40,
    order: 4
  },
  {
    name: 'XP Master',
    description: 'Earn 1000 XP',
    icon: '/achievements/xp-1000.png',
    category: 'xp',
    conditions: { totalXP: 1000 },
    reward: { xp: 50 },
    rarity: 'rare',
    points: 50,
    order: 5
  },
  {
    name: 'Course Completer',
    description: 'Complete your first course',
    icon: '/achievements/course-complete.png',
    category: 'courses',
    conditions: { coursesCompleted: 1 },
    reward: { xp: 100 },
    rarity: 'epic',
    points: 75,
    order: 6
  },
  {
    name: 'Month Long Streak',
    description: 'Maintain a 30-day learning streak',
    icon: '/achievements/streak-30.png',
    category: 'streak',
    conditions: { streakDays: 30 },
    reward: { xp: 200 },
    rarity: 'legendary',
    points: 100,
    order: 7
  },
  {
    name: 'Early Bird',
    description: 'Complete a lesson before 9 AM',
    icon: '/achievements/early-bird.png',
    category: 'special',
    conditions: {},
    reward: { xp: 10 },
    rarity: 'common',
    points: 5,
    order: 8
  }
];

const sampleVocabulary = [
  {
    word: 'hello',
    language: { code: 'en', name: 'English' },
    translations: [
      { language: { code: 'es', name: 'Spanish' }, translation: 'hola', partOfSpeech: 'interjection' },
      { language: { code: 'fr', name: 'French' }, translation: 'bonjour', partOfSpeech: 'interjection' },
      { language: { code: 'de', name: 'German' }, translation: 'hallo', partOfSpeech: 'interjection' }
    ],
    partOfSpeech: 'interjection',
    examples: [
      { sentence: 'Hello, how are you?', translation: 'Hola, ¿cómo estás?', audio: '' }
    ],
    categories: ['greetings'],
    isCommon: true
  },
  {
    word: 'goodbye',
    language: { code: 'en', name: 'English' },
    translations: [
      { language: { code: 'es', name: 'Spanish' }, translation: 'adiós', partOfSpeech: 'interjection' },
      { language: { code: 'fr', name: 'French' }, translation: 'au revoir', partOfSpeech: 'interjection' }
    ],
    partOfSpeech: 'interjection',
    examples: [
      { sentence: 'Goodbye, see you later!', translation: '¡Adiós, hasta luego!', audio: '' }
    ],
    categories: ['greetings'],
    isCommon: true
  },
  {
    word: 'thank you',
    language: { code: 'en', name: 'English' },
    translations: [
      { language: { code: 'es', name: 'Spanish' }, translation: 'gracias', partOfSpeech: 'interjection' },
      { language: { code: 'fr', name: 'French' }, translation: 'merci', partOfSpeech: 'interjection' }
    ],
    partOfSpeech: 'interjection',
    examples: [
      { sentence: 'Thank you very much!', translation: '¡Muchas gracias!', audio: '' }
    ],
    categories: ['greetings'],
    isCommon: true
  }
];

// Seed function
const seedDatabase = async () => {
  try {
    // Connect to database
    await connectDB();
    
    console.log('Connected to MongoDB for seeding...');
    
    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Course.deleteMany({});
    await Lesson.deleteMany({});
    await Exercise.deleteMany({});
    await Achievement.deleteMany({});
    await Vocabulary.deleteMany({});
    
    // Create achievements
    console.log('Creating achievements...');
    const achievements = await Achievement.create(sampleAchievements);
    console.log(`Created ${achievements.length} achievements`);
    
    // Create vocabulary
    console.log('Creating vocabulary...');
    const vocabulary = await Vocabulary.create(sampleVocabulary);
    console.log(`Created ${vocabulary.length} vocabulary items`);
    
    // Create sample courses and lessons for Spanish
    console.log('Creating Spanish course...');
    const spanishCourse = await Course.create({
      title: 'Spanish for Beginners',
      description: 'Learn the basics of Spanish language including greetings, common phrases, and essential vocabulary.',
      language: { code: 'es', name: 'Spanish', flag: '/flags/es.png' },
      fromLanguage: { code: 'en', name: 'English' },
      category: 'beginner',
      difficulty: 1,
      image: '/courses/spanish.jpg',
      color: '#E63946',
      skills: ['greetings', 'introductions', 'basic phrases'],
      estimatedHours: 10,
      isPublished: true,
      order: 1
    });
    
    // Create lessons for Spanish course
    console.log('Creating lessons for Spanish course...');
    const spanishLessons = await Promise.all([
      Lesson.create({
        title: 'Greetings and Introductions',
        description: 'Learn how to greet people and introduce yourself in Spanish.',
        course: spanishCourse._id,
        order: 1,
        skills: ['greetings', 'introductions'],
        estimatedMinutes: 10,
        xpReward: 20,
        difficulty: 1,
        isLocked: false,
        unlockConditions: { completePrevious: false },
        grammarNotes: 'In Spanish, there are formal and informal ways to address people. "Hola" is informal, while "Buenos días/tardes/noches" can be used in both formal and informal contexts.',
        vocabulary: [
          { word: 'hola', translation: 'hello', partOfSpeech: 'interjection' },
          { word: 'adiós', translation: 'goodbye', partOfSpeech: 'interjection' },
          { word: 'gracias', translation: 'thank you', partOfSpeech: 'interjection' },
          { word: 'por favor', translation: 'please', partOfSpeech: 'adverb' }
        ],
        culturalNotes: 'In Spanish-speaking countries, it\'s common to greet with a kiss on the cheek or a handshake, depending on the relationship.',
        tips: ['Practice with a friend to improve your pronunciation'],
        isPublished: true
      }),
      Lesson.create({
        title: 'Common Phrases',
        description: 'Learn essential phrases for everyday conversations.',
        course: spanishCourse._id,
        order: 2,
        skills: ['basic phrases', 'conversation'],
        estimatedMinutes: 10,
        xpReward: 25,
        difficulty: 1,
        isLocked: true,
        unlockConditions: { completePrevious: true, minXP: 20 },
        grammarNotes: 'Spanish sentences often start with the subject, followed by the verb, and then the object.',
        vocabulary: [
          { word: '¿Cómo estás?', translation: 'How are you?', partOfSpeech: 'phrase' },
          { word: 'Estoy bien', translation: 'I am well', partOfSpeech: 'phrase' },
          { word: '¿Qué tal?', translation: 'How are you? (informal)', partOfSpeech: 'phrase' }
        ],
        culturalNotes: 'In many Spanish-speaking countries, people often ask about your family as a sign of friendliness.',
        tips: ['Try to think in Spanish instead of translating from English'],
        isPublished: true
      }),
      Lesson.create({
        title: 'Numbers and Counting',
        description: 'Learn numbers from 1 to 100 and how to use them in sentences.',
        course: spanishCourse._id,
        order: 3,
        skills: ['numbers', 'counting'],
        estimatedMinutes: 15,
        xpReward: 30,
        difficulty: 2,
        isLocked: true,
        unlockConditions: { completePrevious: true, minXP: 45 },
        grammarNotes: 'Spanish numbers are relatively regular. Note that numbers from 21-29 are formed differently than in English.',
        vocabulary: [
          { word: 'uno', translation: 'one', partOfSpeech: 'noun' },
          { word: 'dos', translation: 'two', partOfSpeech: 'noun' },
          { word: 'tres', translation: 'three', partOfSpeech: 'noun' },
          { word: 'veinte', translation: 'twenty', partOfSpeech: 'noun' }
        ],
        culturalNotes: 'In some Spanish-speaking countries, people use different number systems for certain contexts.',
        tips: ['Practice counting objects around you'],
        isPublished: true
      })
    ]);
    
    // Add lessons to course
    spanishCourse.lessons = spanishLessons.map(l => l._id);
    await spanishCourse.save();
    
    console.log(`Created ${spanishLessons.length} lessons for Spanish course`);
    
    // Create exercises for the first Spanish lesson
    console.log('Creating exercises for Spanish lessons...');
    const spanishExercises = await Promise.all([
      // Translation exercises
      Exercise.create({
        type: 'translation',
        lesson: spanishLessons[0]._id,
        prompt: { text: 'Translate "hello" to Spanish' },
        correctAnswer: 'hola',
        options: [],
        difficulty: 1,
        xpReward: 5,
        timeLimit: 30,
        skills: ['greetings'],
        grammarPoints: ['basic vocabulary'],
        explanation: { text: 'The Spanish word for "hello" is "hola". It can be used in both formal and informal contexts.' },
        hints: ['Starts with the letter H', 'Has 4 letters'],
        isPublished: true,
        order: 1
      }),
      Exercise.create({
        type: 'reverse_translation',
        lesson: spanishLessons[0]._id,
        prompt: { text: 'Translate "adiós" to English' },
        correctAnswer: 'goodbye',
        options: [],
        difficulty: 1,
        xpReward: 5,
        timeLimit: 30,
        skills: ['greetings'],
        explanation: { text: '"Adiós" means "goodbye" in English. It\'s used when leaving or saying farewell.' },
        hints: ['Starts with the letter G', 'Has 7 letters'],
        isPublished: true,
        order: 2
      }),
      // Multiple choice exercise
      Exercise.create({
        type: 'multiple_choice',
        lesson: spanishLessons[0]._id,
        prompt: { text: 'How do you say "thank you" in Spanish?' },
        correctAnswer: 'gracias',
        options: [
          { text: 'hola', isCorrect: false },
          { text: 'gracias', isCorrect: true },
          { text: 'adiós', isCorrect: false },
          { text: 'por favor', isCorrect: false }
        ],
        difficulty: 1,
        xpReward: 10,
        timeLimit: 20,
        skills: ['greetings'],
        explanation: { text: 'The correct answer is "gracias". This is the most common way to say "thank you" in Spanish.' },
        hints: ['It\'s the opposite of being ungrateful'],
        isPublished: true,
        order: 3
      }),
      // Fill in the blank
      Exercise.create({
        type: 'fill_blank',
        lesson: spanishLessons[0]._id,
        prompt: { text: 'Fill in the blank: "_____, ¿cómo estás?"' },
        correctAnswer: 'Hola',
        blanks: [
          {
            position: 0,
            correctAnswer: 'Hola',
            options: ['Hola', 'Adiós', 'Gracias', 'Por favor']
          }
        ],
        difficulty: 2,
        xpReward: 10,
        timeLimit: 30,
        skills: ['greetings'],
        explanation: { text: 'The correct word is "Hola" which means "Hello" in Spanish.' },
        hints: ['This is a greeting word'],
        isPublished: true,
        order: 4
      }),
      // Matching exercise
      Exercise.create({
        type: 'matching',
        lesson: spanishLessons[0]._id,
        prompt: { text: 'Match the Spanish words to their English translations' },
        correctAnswer: 'hola-hello,adiós-goodbye,gracias-thank you',
        pairs: [
          { left: 'hola', right: 'hello' },
          { left: 'adiós', right: 'goodbye' },
          { left: 'gracias', right: 'thank you' }
        ],
        difficulty: 2,
        xpReward: 15,
        timeLimit: 60,
        skills: ['greetings', 'vocabulary'],
        explanation: { text: 'These are basic Spanish greetings and their English equivalents.' },
        hints: [],
        isPublished: true,
        order: 5
      })
    ]);
    
    // Add exercises to lessons
    spanishLessons[0].exercises = spanishExercises.map(e => e._id);
    await spanishLessons[0].save();
    
    console.log(`Created ${spanishExercises.length} exercises for Spanish lessons`);
    
    // Create a sample user
    console.log('Creating sample user...');
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const sampleUser = await User.create({
      username: 'demo',
      email: 'demo@example.com',
      password: hashedPassword,
      profile: {
        displayName: 'Demo User',
        bio: 'This is a demo account for testing the Duolingo clone.',
        avatar: '/avatars/demo.png',
        language: 'en',
        country: 'US'
      },
      learningLanguage: 'es',
      nativeLanguage: 'en',
      dailyGoal: 20,
      xp: 100,
      level: 2,
      streak: {
        current: 5,
        longest: 10,
        lastActivity: new Date()
      },
      achievements: [achievements[0]._id], // First Steps achievement
      courses: [
        {
          course: spanishCourse._id,
          progress: 25,
          completedLessons: [spanishLessons[0]._id],
          currentLesson: spanishLessons[1]._id
        }
      ]
    });
    
    console.log('Created sample user:', sampleUser.username);
    
    // Create an admin user
    console.log('Creating admin user...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    
    const adminUser = await User.create({
      username: 'admin',
      email: 'admin@example.com',
      password: adminPassword,
      profile: {
        displayName: 'Admin User',
        bio: 'Administrator account',
        avatar: '/avatars/admin.png',
        language: 'en',
        country: 'US'
      },
      learningLanguage: 'es',
      nativeLanguage: 'en',
      role: 'admin',
      dailyGoal: 50,
      xp: 500,
      level: 5,
      streak: {
        current: 30,
        longest: 30,
        lastActivity: new Date()
      },
      achievements: achievements.slice(0, 5).map(a => a._id)
    });
    
    console.log('Created admin user:', adminUser.username);
    
    console.log('\n✅ Seeding completed successfully!');
    console.log('\nSample accounts:');
    console.log('- Demo user: demo@example.com / password123');
    console.log('- Admin user: admin@example.com / admin123');
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

// Run the seed function
seedDatabase();
