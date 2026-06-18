const User = require('../models/User');
const Achievement = require('../models/Achievement');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

// @desc    Get all achievements
// @route   GET /api/achievements
// @access  Public
const getAllAchievements = async (req, res) => {
  try {
    const achievements = await Achievement.find()
      .sort({ order: 1 });
    
    res.status(200).json({
      success: true,
      data: achievements
    });
  } catch (error) {
    console.error('Get all achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get achievements by category
// @route   GET /api/achievements/category/:category
// @access  Public
const getAchievementsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    const achievements = await Achievement.getByCategory(category);
    
    res.status(200).json({
      success: true,
      data: achievements
    });
  } catch (error) {
    console.error('Get achievements by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's achievements
// @route   GET /api/achievements/my-achievements
// @access  Private
const getMyAchievements = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('achievements');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get all achievements to check which ones are unlocked
    const allAchievements = await Achievement.find();
    
    // Check which achievements are unlocked
    const achievementsWithStatus = allAchievements.map(achievement => {
      const isUnlocked = user.achievements.some(a => a._id.toString() === achievement._id.toString());
      
      return {
        ...achievement.toObject(),
        isUnlocked,
        unlockedAt: isUnlocked ? user.achievements.find(a => a._id.toString() === achievement._id.toString()).createdAt : null
      };
    });
    
    // Group by category
    const byCategory = {};
    achievementsWithStatus.forEach(achievement => {
      if (!byCategory[achievement.category]) {
        byCategory[achievement.category] = [];
      }
      byCategory[achievement.category].push(achievement);
    });
    
    // Calculate statistics
    const totalAchievements = achievementsWithStatus.length;
    const unlockedAchievements = achievementsWithStatus.filter(a => a.isUnlocked).length;
    const unlockPercentage = totalAchievements > 0 ? Math.round((unlockedAchievements / totalAchievements) * 100) : 0;
    
    // Calculate total points from unlocked achievements
    const totalPoints = achievementsWithStatus
      .filter(a => a.isUnlocked)
      .reduce((sum, a) => sum + a.points, 0);
    
    res.status(200).json({
      success: true,
      data: {
        achievements: achievementsWithStatus,
        byCategory,
        statistics: {
          totalAchievements,
          unlockedAchievements,
          unlockPercentage,
          totalPoints
        }
      }
    });
  } catch (error) {
    console.error('Get my achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Check and unlock new achievements
// @route   POST /api/achievements/check
// @access  Private
const checkAchievements = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('achievements');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get all achievements
    const allAchievements = await Achievement.find();
    
    // Get user's enrolled courses
    const enrolledCourses = await Course.find({
      _id: { $in: user.courses.map(c => c.course) }
    });
    
    // Get user's completed lessons
    const completedLessonIds = user.courses.reduce((arr, course) => {
      return [...arr, ...course.completedLessons];
    }, []);
    
    const completedLessons = await Lesson.find({
      _id: { $in: completedLessonIds }
    });
    
    // Get user's progress statistics
    const progressStats = await Progress.getStatistics(req.user.id);
    
    // Check each achievement
    const newlyUnlocked = [];
    
    for (const achievement of allAchievements) {
      // Skip if already unlocked
      if (user.achievements.some(a => a._id.toString() === achievement._id.toString())) {
        continue;
      }
      
      const conditions = achievement.conditions;
      let isUnlocked = true;
      
      // Check streak conditions
      if (conditions.streakDays > 0 && user.streak.longest < conditions.streakDays) {
        isUnlocked = false;
      }
      
      // Check XP conditions
      if (conditions.totalXP > 0 && user.xp < conditions.totalXP) {
        isUnlocked = false;
      }
      
      // Check level conditions
      if (conditions.level > 0 && user.level < conditions.level) {
        isUnlocked = false;
      }
      
      // Check lessons completed
      if (conditions.lessonsCompleted > 0 && completedLessons.length < conditions.lessonsCompleted) {
        isUnlocked = false;
      }
      
      // Check courses completed
      if (conditions.coursesCompleted > 0) {
        const completedCourses = user.courses.filter(course => {
          return course.completedLessons.length >= course.course.lessons.length;
        }).length;
        if (completedCourses < conditions.coursesCompleted) {
          isUnlocked = false;
        }
      }
      
      // Check exercises completed
      if (conditions.exercisesCompleted > 0 && progressStats.totalAttempts < conditions.exercisesCompleted) {
        isUnlocked = false;
      }
      
      // Check accuracy rate
      if (conditions.accuracyRate > 0 && progressStats.overallAccuracy < conditions.accuracyRate) {
        isUnlocked = false;
      }
      
      // Check perfect lessons (all exercises correct on first try)
      if (conditions.perfectLessons > 0) {
        // This would require more detailed tracking
        // For now, skip this check
      }
      
      // Check days active
      if (conditions.daysActive > 0) {
        const daysActive = Math.ceil((new Date() - user.createdAt) / (1000 * 60 * 60 * 24));
        if (daysActive < conditions.daysActive) {
          isUnlocked = false;
        }
      }
      
      if (isUnlocked) {
        newlyUnlocked.push(achievement);
        
        // Add achievement to user
        user.achievements.push(achievement._id);
        
        // Award XP for achievement
        if (achievement.reward.xp > 0) {
          await user.addXP(achievement.reward.xp);
        }
      }
    }
    
    if (newlyUnlocked.length > 0) {
      await user.save();
    }
    
    res.status(200).json({
      success: true,
      newlyUnlocked,
      message: `${newlyUnlocked.length} new achievements unlocked!`
    });
  } catch (error) {
    console.error('Check achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get leaderboard
// @route   GET /api/leaderboard
// @access  Public
const getLeaderboard = async (req, res) => {
  try {
    const { limit = 50, page = 1, timeframe = 'all' } = req.query;
    
    let startDate;
    switch (timeframe) {
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate = new Date(0); // All time
    }
    
    // Get users sorted by XP
    const users = await User.find({
      createdAt: { $gte: startDate }
    })
      .sort({ xp: -1, level: -1 })
      .select('username profile.displayName xp level streak avatar')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments({
      createdAt: { $gte: startDate }
    });
    
    // Add rank to each user
    const rankedUsers = users.map((user, index) => ({
      rank: (page - 1) * limit + index + 1,
      ...user.toObject()
    }));
    
    res.status(200).json({
      success: true,
      data: rankedUsers,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      },
      timeframe
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get friends leaderboard
// @route   GET /api/leaderboard/friends
// @access  Private
const getFriendsLeaderboard = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Get user's friends
    const friends = await User.find({
      _id: { $in: user.friends }
    })
      .sort({ xp: -1, level: -1 })
      .select('username profile.displayName xp level streak avatar');
    
    // Add user's own data
    const userData = {
      _id: user._id,
      username: user.username,
      profile: user.profile,
      xp: user.xp,
      level: user.level,
      streak: user.streak,
      avatar: user.profile.avatar
    };
    
    // Combine and sort
    const allUsers = [...friends, userData];
    const sortedUsers = allUsers.sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      if (b.level !== a.level) return b.level - a.level;
      return b.streak.current - a.streak.current;
    });
    
    // Add rank
    const rankedUsers = sortedUsers.map((user, index) => ({
      rank: index + 1,
      ...user
    }));
    
    res.status(200).json({
      success: true,
      data: rankedUsers
    });
  } catch (error) {
    console.error('Get friends leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user's streak information
// @route   GET /api/streak
// @access  Private
const getStreak = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Calculate streak information
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let streakStatus = 'active';
    let daysUntilReset = 0;
    
    if (user.streak.lastActivity) {
      const lastActivity = new Date(user.streak.lastActivity);
      lastActivity.setHours(0, 0, 0, 0);
      
      const diffDays = Math.ceil((today - lastActivity) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        streakStatus = 'active';
        daysUntilReset = 0;
      } else if (diffDays === 1) {
        streakStatus = 'can_continue';
        daysUntilReset = 0;
      } else if (diffDays < user.streak.current + 1) {
        streakStatus = 'broken';
        daysUntilReset = 0;
      } else {
        streakStatus = 'inactive';
        daysUntilReset = diffDays - user.streak.current;
      }
    } else {
      streakStatus = 'inactive';
      daysUntilReset = 0;
    }
    
    // Calculate next milestone
    const nextMilestone = Math.ceil(user.streak.longest / 7) * 7;
    const milestoneProgress = user.streak.longest > 0 
      ? Math.min(100, Math.round((user.streak.longest / nextMilestone) * 100))
      : 0;
    
    res.status(200).json({
      success: true,
      data: {
        currentStreak: user.streak.current,
        longestStreak: user.streak.longest,
        lastActivity: user.streak.lastActivity,
        streakStatus,
        daysUntilReset,
        nextMilestone,
        milestoneProgress
      }
    });
  } catch (error) {
    console.error('Get streak error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get daily goal progress
// @route   GET /api/daily-goal
// @access  Private
const getDailyGoal = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Get today's XP earnings
    const progressRecords = await Progress.find({
      user: req.user.id,
      'attempts.timestamp': { $gte: today }
    });
    
    let xpEarnedToday = 0;
    let exercisesCompletedToday = 0;
    let correctAnswersToday = 0;
    
    progressRecords.forEach(record => {
      record.attempts.forEach(attempt => {
        if (attempt.isCorrect) {
          xpEarnedToday += 5; // Assuming 5 XP per correct answer
          correctAnswersToday += 1;
        }
        exercisesCompletedToday += 1;
      });
    });
    
    // Also check for lesson completions today
    const lessonCompletions = await User.find({
      _id: req.user.id,
      'courses.completedLessons': { $exists: true }
    });
    
    // This is a simplified calculation
    const goalProgress = Math.min(100, Math.round((xpEarnedToday / user.dailyGoal) * 100));
    const isGoalAchieved = xpEarnedToday >= user.dailyGoal;
    
    res.status(200).json({
      success: true,
      data: {
        dailyGoal: user.dailyGoal,
        xpEarnedToday,
        exercisesCompletedToday,
        correctAnswersToday,
        goalProgress,
        isGoalAchieved,
        remainingXP: Math.max(0, user.dailyGoal - xpEarnedToday)
      }
    });
  } catch (error) {
    console.error('Get daily goal error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update daily goal
// @route   PUT /api/daily-goal
// @access  Private
const updateDailyGoal = async (req, res) => {
  try {
    const { dailyGoal } = req.body;
    
    if (dailyGoal < 5 || dailyGoal > 100) {
      return res.status(400).json({
        success: false,
        message: 'Daily goal must be between 5 and 100 XP'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.dailyGoal = dailyGoal;
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Daily goal updated successfully',
      dailyGoal: user.dailyGoal
    });
  } catch (error) {
    console.error('Update daily goal error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getAllAchievements,
  getAchievementsByCategory,
  getMyAchievements,
  checkAchievements,
  getLeaderboard,
  getFriendsLeaderboard,
  getStreak,
  getDailyGoal,
  updateDailyGoal
};
