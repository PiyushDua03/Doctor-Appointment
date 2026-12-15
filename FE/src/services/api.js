// Unified API Client for DoctorP React Application

function normalizeApiBaseUrl(raw) {
  const cleaned = String(raw || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '/api';
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }
  return cleaned;
}

const DEFAULT_PROD_API_URL = 'https://doctor-appointment-10-enoj.onrender.com/api';

const API_BASE_URL = (() => {
  if (typeof window !== 'undefined' && window.DOCTORP_API_URL) {
    return normalizeApiBaseUrl(window.DOCTORP_API_URL);
  }
  if (import.meta?.env?.VITE_API_BASE_URL) {
    return normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
  }
  // Use same-origin /api locally (Vite proxy / Express) and when hosted directly on the Render API domain
  if (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', 'doctor-appointment-10-enoj.onrender.com'].includes(window.location.hostname)
  ) {
    return '/api';
  }
  // Fallback to live Render CE2 backend when FE is deployed standalone (Vercel / Netlify / Static Site)
  return import.meta?.env?.PROD ? DEFAULT_PROD_API_URL : '/api';
})();

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('doctorp_token');
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    // Only fallback to local port 5000 during local development
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost && err.message?.includes('Failed to fetch') && !url.includes(':5000')) {
      const directUrl = `http://localhost:5000/api${cleanEndpoint}`;
      const response = await fetch(directUrl, {
        ...options,
        headers,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.message || `Request failed with status ${response.status}`);
        error.status = response.status;
        error.data = data;
        throw error;
      }
      return data;
    }
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export { API_BASE_URL };
