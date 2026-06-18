import { create } from 'zustand';

const useCourseStore = create((set, get) => ({
  // State
  courses: [],
  currentCourse: null,
  isLoading: false,
  error: null,
  filters: {
    language: '',
    category: '',
    difficulty: '',
    search: ''
  },

  // Actions
  setCourses: (courses) => {
    set({ courses, error: null });
  },

  setCurrentCourse: (course) => {
    set({ currentCourse: course, error: null });
  },

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  setError: (error) => {
    set({ error });
  },

  setFilters: (filters) => {
    set({ filters });
  },

  // Get courses by language
  getCoursesByLanguage: (languageCode) => {
    const { courses } = get();
    return courses.filter(course => course.language?.code === languageCode);
  },

  // Get popular courses
  getPopularCourses: (limit = 10) => {
    const { courses } = get();
    return courses
      .sort((a, b) => (b.students || 0) - (a.students || 0))
      .slice(0, limit);
  },

  // Get recommended courses for user
  getRecommendedCourses: (user) => {
    const { courses } = get();
    if (!user) return [];
    
    const enrolledCourseIds = user.courses?.map(c => c.course?._id) || [];
    const userLanguage = user.learningLanguage || 'es';
    
    return courses
      .filter(course => 
        course.language?.code === userLanguage && 
        !enrolledCourseIds.includes(course._id)
      )
      .sort((a, b) => a.difficulty - b.difficulty);
  },

  // Clear state
  clear: () => {
    set({
      courses: [],
      currentCourse: null,
      isLoading: false,
      error: null
    });
  }
}));

export { useCourseStore };
