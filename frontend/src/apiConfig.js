// Centralized API configuration for local dev and cloud deployment (Vercel & Render)
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const API_V1 = `${API_BASE_URL}/api/v1`;
export const HEALTH_ENDPOINT = `${API_BASE_URL}/health`;
