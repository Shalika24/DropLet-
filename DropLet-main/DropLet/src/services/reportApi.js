import axios from 'axios';

import Constants from 'expo-constants';
import { Platform } from 'react-native';

const deriveBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl?.length) {
    return envUrl;
  }

import { getApiRoot } from './goalApi';

// Base URL for the API - unified with goalApi root (e.g., http://10.0.2.2:4000/api)
const BASE_URL = getApiRoot();


  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.hostUri;
  if (hostUri) {
    const [hostname] = hostUri.split(':');
    if (hostname) {
      return `http://${hostname}:4000/api`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api';
  }

  return 'http://localhost:4000/api';
};

// Base URL for the API - pulled from Expo env or derived for local dev
const api = axios.create({
  baseURL: deriveBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Report API service
export const reportApi = {
  // Create a new report
  createReport: async (reportData) => {
    try {
      const response = await api.post('/reports', reportData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to create report');
    }
  },

  // Get all reports
  getAllReports: async (filters = {}) => {
    try {
      const response = await api.get('/reports', { params: filters });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch reports');
    }
  },

  // Get a specific report by ID
  getReportById: async (reportId) => {
    try {
      const response = await api.get(`/reports/${reportId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch report');
    }
  },

  // Edit/Update a report
  editReport: async (reportId, updateData) => {
    try {
      const response = await api.put(`/reports/${reportId}`, updateData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to update report');
    }
  },

  // Delete a report
  deleteReport: async (reportId) => {
    try {
      const response = await api.delete(`/reports/${reportId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to delete report');
    }
  },

  // Share a report
  shareReport: async (reportId, shareType = 'link') => {
    try {
      const response = await api.post(`/reports/${reportId}/share`, { shareType });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to generate share data');
    }
  },

  // Get report analytics
  getReportAnalytics: async (reportId) => {
    try {
      const response = await api.get(`/reports/${reportId}/analytics`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch analytics');
    }
  },

  // Update report status
  updateReportStatus: async (reportId, status) => {
    try {
      const response = await api.put(`/reports/${reportId}/status`, { status });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to update status');
    }
  },

  // Cancel a report
  cancelReport: async (reportId) => {
    try {
      const response = await api.put(`/reports/${reportId}/cancel`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to cancel report');
    }
  },
};

export default reportApi;
