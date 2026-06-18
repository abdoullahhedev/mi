import { create } from 'zustand';

const useExerciseStore = create((set, get) => ({
  // State
  currentExercise: null,
  exercises: [],
  userAnswers: {},
  results: {},
  timeRemaining: 0,
  timer: null,
  isSubmitting: false,
  isLoading: false,
  error: null,

  // Actions
  setCurrentExercise: (exercise) => {
    set({ currentExercise: exercise, error: null });
  },

  setExercises: (exercises) => {
    set({ exercises, error: null });
  },

  setUserAnswer: (exerciseId, answer) => {
    set(state => ({
      userAnswers: {
        ...state.userAnswers,
        [exerciseId]: answer
      }
    }));
  },

  setResult: (exerciseId, result) => {
    set(state => ({
      results: {
        ...state.results,
        [exerciseId]: result
      }
    }));
  },

  setTimeRemaining: (time) => {
    set({ timeRemaining: time });
  },

  setTimer: (timer) => {
    set({ timer });
  },

  setSubmitting: (isSubmitting) => {
    set({ isSubmitting });
  },

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  setError: (error) => {
    set({ error });
  },

  // Start timer
  startTimer: (duration, onComplete) => {
    const timer = setInterval(() => {
      set(state => {
        const newTime = state.timeRemaining - 1;
        if (newTime <= 0) {
          clearInterval(state.timer);
          if (onComplete) onComplete();
          return { timeRemaining: 0, timer: null };
        }
        return { timeRemaining: newTime };
      });
    }, 1000);
    
    set({ timer, timeRemaining: duration });
  },

  // Stop timer
  stopTimer: () => {
    set(state => {
      if (state.timer) {
        clearInterval(state.timer);
      }
      return { timer: null };
    });
  },

  // Get result for specific exercise
  getResult: (exerciseId) => {
    const { results } = get();
    return results[exerciseId] || null;
  },

  // Get user answer for specific exercise
  getUserAnswer: (exerciseId) => {
    const { userAnswers } = get();
    return userAnswers[exerciseId] || '';
  },

  // Check if exercise is answered
  isAnswered: (exerciseId) => {
    const { userAnswers } = get();
    return !!userAnswers[exerciseId];
  },

  // Check if exercise is correct
  isCorrect: (exerciseId) => {
    const { results } = get();
    const result = results[exerciseId];
    return result?.isCorrect || false;
  },

  // Get XP earned from exercise
  getXPEarned: (exerciseId) => {
    const { results } = get();
    const result = results[exerciseId];
    return result?.xpEarned || 0;
  },

  // Clear state
  clear: () => {
    set({
      currentExercise: null,
      exercises: [],
      userAnswers: {},
      results: {},
      timeRemaining: 0,
      timer: null,
      isSubmitting: false,
      isLoading: false,
      error: null
    });
  },

  // Clear exercise-specific state
  clearExercise: (exerciseId) => {
    set(state => {
      const newUserAnswers = { ...state.userAnswers };
      const newResults = { ...state.results };
      delete newUserAnswers[exerciseId];
      delete newResults[exerciseId];
      
      return {
        userAnswers: newUserAnswers,
        results: newResults
      };
    });
  }
}));

export { useExerciseStore };
