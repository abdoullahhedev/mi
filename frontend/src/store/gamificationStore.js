import { create } from 'zustand';

const useGamificationStore = create((set, get) => ({
  // State
  achievements: [],
  userAchievements: [],
  leaderboard: [],
  friendsLeaderboard: [],
  streak: null,
  dailyGoal: null,
  notifications: [],
  isLoading: false,
  error: null,

  // Actions
  setAchievements: (achievements) => {
    set({ achievements, error: null });
  },

  setUserAchievements: (achievements) => {
    set({ userAchievements: achievements, error: null });
  },

  setLeaderboard: (leaderboard) => {
    set({ leaderboard, error: null });
  },

  setFriendsLeaderboard: (friendsLeaderboard) => {
    set({ friendsLeaderboard, error: null });
  },

  setStreak: (streak) => {
    set({ streak, error: null });
  },

  setDailyGoal: (dailyGoal) => {
    set({ dailyGoal, error: null });
  },

  addNotification: (notification) => {
    set(state => ({
      notifications: [...state.notifications, notification]
    }));
  },

  removeNotification: (id) => {
    set(state => ({
      notifications: state.notifications.filter(n => n.id !== id)
    }));
  },

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  setError: (error) => {
    set({ error });
  },

  // Get unlocked achievements
  getUnlockedAchievements: () => {
    const { userAchievements } = get();
    return userAchievements.filter(a => a.isUnlocked);
  },

  // Get locked achievements
  getLockedAchievements: () => {
    const { userAchievements } = get();
    return userAchievements.filter(a => !a.isUnlocked);
  },

  // Get achievements by category
  getAchievementsByCategory: (category) => {
    const { userAchievements } = get();
    return userAchievements.filter(a => a.category === category);
  },

  // Check if achievement is unlocked
  isAchievementUnlocked: (achievementId) => {
    const { userAchievements } = get();
    const achievement = userAchievements.find(a => a._id === achievementId);
    return achievement?.isUnlocked || false;
  },

  // Calculate achievement unlock percentage
  getAchievementUnlockPercentage: () => {
    const { userAchievements } = get();
    const total = userAchievements.length;
    const unlocked = userAchievements.filter(a => a.isUnlocked).length;
    return total > 0 ? Math.round((unlocked / total) * 100) : 0;
  },

  // Get total points from achievements
  getTotalAchievementPoints: () => {
    const { userAchievements } = get();
    return userAchievements
      .filter(a => a.isUnlocked)
      .reduce((sum, a) => sum + (a.points || 0), 0);
  },

  // Clear state
  clear: () => {
    set({
      achievements: [],
      userAchievements: [],
      leaderboard: [],
      friendsLeaderboard: [],
      streak: null,
      dailyGoal: null,
      notifications: [],
      isLoading: false,
      error: null
    });
  }
}));

export { useGamificationStore };
