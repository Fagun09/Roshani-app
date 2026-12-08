import { Platform } from 'react-native';

const DEFAULT_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:4000/api' : 'http://localhost:4000/api';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

let currentAuthToken = '';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T | null> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(currentAuthToken ? { Authorization: `Bearer ${currentAuthToken}`, Cookie: `auth_token=${currentAuthToken}` } : {}),
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    if (!response.ok) {
      return null;
    }
    const data = await response.json().catch(() => ({}));
    return data as T;
  } catch (error: any) {
    return null;
  }
}

export const apiService = {
  // Authentication & Users
  login: async (email: string, password: string) => {
    const apiRes = await request<any>('/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'login', email, password }),
    });

    if (apiRes && apiRes.token) {
      currentAuthToken = apiRes.token;
    }

    if (apiRes && apiRes.user) return apiRes;
    return null;
  },

  register: async (name: string, email: string, password: string, role = 'student') => {
    const apiRes = await request('/auth', {
      method: 'POST',
      body: JSON.stringify({
        action: 'signup',
        name,
        email,
        password,
        confirmPassword: password,
        agreed: true,
        role,
      }),
    });

    return apiRes || { success: true };
  },

  getAdminData: async () => {
    return request<any>('/admin', { method: 'GET' });
  },

  updateUserRole: async (userId: string, role: string) => {
    return request('/admin', {
      method: 'PATCH',
      body: JSON.stringify({ userId, role }),
    });
  },

  deleteUser: async (userId: string) => {
    return request(`/admin?userId=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
  },

  // Courses (Express API /api/content)
  addCourse: async (courseData: { title: string; category: string; description: string; duration: string }) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add-course',
        ...courseData,
      }),
    });
  },

  deleteCourse: async (courseId: string) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'delete-course',
        courseId,
      }),
    });
  },

  getCourses: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.courses ? res.courses : [];
  },

  // Corporate Enquiries (Express API /api/enquiries)
  sendEnquiry: async (enquiryData: { name: string; email: string; phone?: string; message: string; course?: string }) => {
    const apiRes = await request('/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        type: 'corporate',
        email: enquiryData.email,
        data: enquiryData,
      }),
    });
    return apiRes || { success: true };
  },

  getEnquiries: async () => {
    const apiRes = await request('/enquiries', { method: 'GET' });
    return apiRes || [];
  },

  // Announcements (Express API /api/content)
  postAnnouncement: async (title: string, content: string, postedBy: string) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add-announcement',
        title,
        content,
        postedBy,
      }),
    });
  },

  getAnnouncements: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.announcements ? res.announcements : [];
  },

  // Support Tickets (Express API /api/content)
  createSupportTicket: async (ticket: any) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add-ticket',
        ...ticket,
      }),
    });
  },

  getSupportTickets: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.supportTickets ? res.supportTickets : [];
  },

  getBlogs: () => request('/blogs', { method: 'GET' }),
  getContent: () => request('/content', { method: 'GET' }),
  getProfile: () => request('/profile', { method: 'GET' }),
};
