import { Platform } from 'react-native';

// Standard local API URL handling:
// - Android Emulator uses 10.0.2.2 to access localhost of host machine
// - Web / iOS / Real Device uses localhost or environment variable
const DEFAULT_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:4000/api' : 'http://localhost:4000/api';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }
    return data as T;
  } catch (error: any) {
    console.warn(`API call error [${url}]:`, error.message);
    throw error;
  }
}

export const apiService = {
  // Auth endpoints
  login: (email: string, password: string) =>
    request('/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'login', email, password }),
    }),

  register: (name: string, email: string, password: string, role = 'student') =>
    request('/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'signup', name, email, password, role }),
    }),

  // Admin endpoints
  getAdminData: () => request('/admin', { method: 'GET' }),
  updateUserRole: (userId: string, role: string) =>
    request('/admin', {
      method: 'PATCH',
      body: JSON.stringify({ userId, role }),
    }),
  deleteUser: (userId: string) =>
    request(`/admin?userId=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),

  // Enquiries endpoints
  sendEnquiry: (enquiryData: { name: string; email: string; phone?: string; message: string; course?: string }) =>
    request('/enquiries', {
      method: 'POST',
      body: JSON.stringify(enquiryData),
    }),
  getEnquiries: () => request('/enquiries', { method: 'GET' }),

  // Blogs & Content endpoints
  getBlogs: () => request('/blogs', { method: 'GET' }),
  getContent: () => request('/content', { method: 'GET' }),
  getProfile: () => request('/profile', { method: 'GET' }),
};
