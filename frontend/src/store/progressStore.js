import { create } from 'zustand';

const useProgressStore = create((set, get) => ({
  // State
  overallProgress: null,
  courseProgress: {},
  lessonProgress: {},
  exerciseHistory: [],
  dailyStats: null,
  isLoading: false,
  error: null,

  // Actions
  setOverallProgress: (progress) => {
    set({ overallProgress: progress, error: null });
  },

  setCourseProgress: (courseId, progress) => {
    set(state => ({
      courseProgress: {
        ...state.courseProgress,
        [courseId]: progress
      },
      error: null
    }));
  },

  setLessonProgress: (lessonId, progress) => {
    set(state => ({
      lessonProgress: {
        ...state.lessonProgress,
        [lessonId]: progress
      },
      error: null
    }));
  },

  setExerciseHistory: (history) => {
    set({ exerciseHistory: history, error: null });
  },

  setDailyStats: (stats) => {
    set({ dailyStats: stats, error: null });
  },

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  setError: (error) => {
    set({ error });
  },

  // Get progress for specific course
  getCourseProgress: (courseId) => {
    const { courseProgress } = get();
    return courseProgress[courseId] || null;
  },

  // Get progress for specific lesson
  getLessonProgress: (lessonId) => {
    const { lessonProgress } = get();
    return lessonProgress[lessonId] || null;
  },

  // Calculate XP for next level
  calculateXPForNextLevel: (level) => {
    return Math.floor(100 * Math.pow(1.5, level - 1));
  },

  // Calculate level progress percentage
  calculateLevelProgress: (xp, level) => {
    const xpForNextLevel = Math.floor(100 * Math.pow(1.5, level - 1));
    const xpInCurrentLevel = xp - (xpForNextLevel - Math.floor(100 * Math.pow(1.5, level - 2)) || 0);
    return Math.min(100, Math.max(0, (xpInCurrentLevel / xpForNextLevel) * 100));
  },

  // Clear state
  clear: () => {
    set({
      overallProgress: null,
      courseProgress: {},
      lessonProgress: {},
      exerciseHistory: [],
      dailyStats: null,
      isLoading: false,
      error: null
    });
  }
}));

export { useProgressStore };
