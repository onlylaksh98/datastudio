import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL
});

// Automatically inject Authorization token if available in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('datasci_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const loadSample = (dataset) => api.post('/load-sample', { dataset });
export const getSampleDatasets = () => api.get('/sample-datasets');
export const getData = (params) => api.get('/data', { params });
export const getSummary = () => api.get('/summary');
export const getColumns = () => api.get('/columns');

export const cleanData = (action, params) => api.post('/clean', { action, params });

export const getStatistics = (type, params) => api.post('/statistics', { type, params });

export const autoAnalyze = () => api.post('/auto-analyze');

export const getVisualization = (config) => api.post('/visualization', config);

export const trainModel = (config) => api.post('/train', config);

export const predict = (modelId, inputData) => api.post('/predict', { model_id: modelId, input_data: inputData });

export const compareModels = () => api.post('/compare-models');

export const getModelResults = () => api.get('/model-results');

export const exportData = (type) => api.post('/export', { type }, { responseType: 'blob' });

// AI (Gemini) endpoints
export const aiAnalyze = () => api.post('/ai-analyze');
export const aiAsk = (question) => api.post('/ai-ask', { question });
export const getAiStatus = () => api.get('/ai-status');
export const setAiKey = (apiKey) => api.post('/set-ai-key', { api_key: apiKey });

// User Activity & Auth Tracking endpoints
export const getUsers = () => api.get('/auth/users');
export const getActiveUsers = () => api.get('/auth/active');
export const getLoginActivity = (limit = 50) => api.get('/auth/activity', { params: { limit } });
export const sendHeartbeat = () => api.post('/auth/heartbeat');
export const getAdminStatus = () => api.get('/auth/admin/status');
export const updateMongoUri = (uri) => api.post('/auth/admin/mongo-uri', { uri });
export const getUserUploads = () => api.get('/auth/admin/user-uploads');

// Dataset History endpoints
export const getDatasetHistory = () => api.get('/datasets/history');
export const loadHistoryDataset = (datasetId) => api.post(`/datasets/history/${datasetId}/load`);
export const deleteHistoryDataset = (datasetId) => api.delete(`/datasets/history/${datasetId}`);

export default api;
