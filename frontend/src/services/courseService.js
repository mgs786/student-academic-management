import api from '../api/axios.js';

export const courseService = {
  // Fetch all unique prefixes
  async getPrefixes() {
    try {
      const response = await api.get('/api/courses/prefixes');
      return response.data.data;
    } catch (error) {
      console.error('Error fetching prefixes:', error);
      throw error;
    }
  },

  // Fetch all course types
  async getCourseTypes() {
    try {
      const response = await api.get('/api/courses/types');
      return response.data.data;
    } catch (error) {
      console.error('Error fetching course types:', error);
      throw error;
    }
  },

  // Fetch filtered courses with pagination
  async getCourses(filters = {}, page = 1, limit = 100) {
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (filters.prefix) queryParams.append('prefix', filters.prefix);
      if (filters.code) queryParams.append('code', filters.code);
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.keyword) queryParams.append('keyword', filters.keyword);
      if (filters.wholeWord !== undefined) {
        queryParams.append('wholeWord', filters.wholeWord.toString());
      }

      const response = await api.get(`/api/courses?${queryParams.toString()}`);
      
      return {
        courses: response.data.data,
        pagination: response.data.pagination,
      };
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }
  },

  // Fetch course details by ID
  async getCourseById(id) {
    try {
      const response = await api.get(`/api/courses/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching course details:', error);
      throw error;
    }
  },
};

