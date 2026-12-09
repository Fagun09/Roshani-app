import { Platform } from 'react-native';

const DEFAULT_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:4000/api' : 'http://localhost:4000/api';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

let currentAuthToken = '';

function getStoredToken(): string {
  if (typeof window !== 'undefined' && window.localStorage) {
    const saved = window.localStorage.getItem('roshani_auth_token');
    if (saved) return saved;
  }
  return currentAuthToken;
}

function setStoredToken(token: string) {
  currentAuthToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem('roshani_auth_token', token);
    } else {
      window.localStorage.removeItem('roshani_auth_token');
    }
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T | null> {
  const token = getStoredToken();
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    credentials: 'include',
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
      setStoredToken(apiRes.token);
    }

    if (apiRes && apiRes.user) return apiRes;
    return null;
  },

  logout: async () => {
    await request('/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'logout' }),
    });
    setStoredToken('');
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

  verifyOtp: async (pendingToken: string, otp: string) => {
    const apiRes = await request<any>('/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'verify-otp', pendingToken, otp }),
    });

    if (apiRes && apiRes.token) {
      setStoredToken(apiRes.token);
    }

    if (apiRes && apiRes.user) {
      return { success: true, user: apiRes.user };
    }
    return { success: false, error: (apiRes && apiRes.error) || 'Verification failed.' };
  },

  googleLoginUrl: (appRedirect?: string) => {
    const base = `${API_BASE_URL}/auth?provider=google&client=app`;
    return appRedirect ? `${base}&app_redirect=${encodeURIComponent(appRedirect)}` : base;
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

  deleteUser: async (userId: string, email?: string) => {
    const query = email || userId;
    return request(`/admin?userId=${encodeURIComponent(query)}&email=${encodeURIComponent(query)}`, {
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

  // Study Materials (Express API /api/content)
  uploadStudyMaterial: async (material: any) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add-material',
        ...material,
      }),
    });
  },

  getStudyMaterials: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.studyMaterials ? res.studyMaterials : [];
  },

  // Assignments (Express API /api/content)
  createAssignment: async (assignment: any) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add-assignment',
        ...assignment,
      }),
    });
  },

  submitAssignment: async (submission: any) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'submit-assignment',
        ...submission,
      }),
    });
  },

  getAssignments: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.assignments ? res.assignments : [];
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

  updateSupportTicket: async (ticketId: string, status?: string, adminReply?: string) => {
    return request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        action: 'update-ticket',
        ticketId,
        status,
        adminReply,
      }),
    });
  },

  getSupportTickets: async () => {
    const res = await request<any>('/content', { method: 'GET' });
    return res && res.supportTickets ? res.supportTickets : [];
  },

  // Live Lectures & Google Meet API
  getGoogleAuthUrl: async () => {
    return request<any>('/lectures?action=google-auth-url', { method: 'GET' });
  },

  disconnectGoogleAccount: async () => {
    return request<any>('/lectures/google/disconnect', { method: 'DELETE' });
  },

  getLectures: async () => {
    const res = await request<any>('/lectures', { method: 'GET' });
    return res || { lectures: [], isGoogleConnected: false, oauthConfigured: false };
  },

  createLecture: async (lectureData: {
    title: string;
    course?: string;
    batch?: string;
    date?: string;
    startTime?: string;
    duration?: number;
    description?: string;
  }) => {
    return request<any>('/lectures', {
      method: 'POST',
      body: JSON.stringify(lectureData),
    });
  },

  updateLectureStatus: async (lectureId: string, status: string) => {
    return request<any>('/lectures', {
      method: 'PATCH',
      body: JSON.stringify({ lectureId, status }),
    });
  },

  cancelLecture: async (lectureId: string) => {
    return request<any>(`/lectures?lectureId=${encodeURIComponent(lectureId)}`, {
      method: 'DELETE',
    });
  },

  getBlogs: () => request('/blogs', { method: 'GET' }),
  getContent: () => request('/content', { method: 'GET' }),
  getProfile: () => request('/profile', { method: 'GET' }),
};
