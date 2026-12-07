// Unified API Client for DoctorP React Application

const API_BASE_URL = (() => {
  if (typeof window !== 'undefined' && window.DOCTORP_API_URL) {
    return window.DOCTORP_API_URL;
  }
  if (import.meta?.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  // When running with Vite dev server (port 5173), Vite proxies /api to port 5000
  // Or in production when served from same host
  return '/api';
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
    // If running Vite standalone and proxy isn't hit, fallback to direct port 5000
    if (err.message?.includes('Failed to fetch') && !url.includes(':5000')) {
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
