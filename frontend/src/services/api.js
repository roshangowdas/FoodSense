import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data?.message || error.message);
    return Promise.reject(error);
  }
);

export const studentService = {
  verifyStudent: async (usn) => {
    return api.get(`/students/${usn}`);
  },
  getStudentMeals: async (usn) => {
    return api.get(`/meals/${usn}`);
  },
  getTodaysMeal: async () => {
    return api.get('/meals/today');
  },
  addMealRecord: async (mealData) => {
    return api.post('/meals', mealData);
  },
  predictQuantity: async (payload) => {
    return api.post('/predict', payload);
  }
};

export const dispenseService = {
  requestDispense: async (payload) => {
    return api.post('/dispense/request', payload);
  },
  getDispenseStatus: async (id) => {
    return api.get(`/dispense/status/${id}`);
  },
  completeDispense: async (payload) => {
    return api.post('/dispense/complete', payload);
  },
  emergencyStop: async () => {
    return api.post('/dispense/emergency-stop');
  }
};

export const adminService = {
  getStudents: async () => {
    return api.get('/admin/students');
  },
  getStudentDetails: async (usn) => {
    return api.get(`/admin/students/${usn}`);
  },
  addStudent: async (studentData) => {
    return api.post('/admin/students', studentData);
  },
  updateStudent: async (usn, studentData) => {
    return api.put(`/admin/students/${usn}`, studentData);
  },
  deleteStudent: async (usn) => {
    return api.delete(`/admin/students/${usn}`);
  },
  uploadStudentCsv: async (formData) => {
    return api.post('/admin/students/bulk-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  importBulkStudents: async (data) => {
    return api.post('/admin/students/bulk-import', data);
  },
  getMeals: async (params) => {
    return api.get('/admin/meals', { params });
  },
  getWasteData: async (params) => {
    return api.get('/admin/waste', { params });
  },
  getDashboardStats: async () => {
    return api.get('/admin/dashboard-stats');
  },
  getStudentMeals: async (usn) => {
    return api.get(`/meals/${usn}`);
  }
};

export default api;
