const API_URL = import.meta.env.VITE_API_URL || '';

const getHeaders = (headers = {}, isFormData = false) => {
  const token = localStorage.getItem('adminToken');
  const auth = token && token !== 'authenticated' ? { Authorization: `Bearer ${token}` } : {};
  return isFormData ? { ...auth, ...headers } : { 'Content-Type': 'application/json', ...auth, ...headers };
};

const request = async (url, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_URL}${url}`, { credentials: 'include', ...options, headers: getHeaders(options.headers, isFormData) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw { status: response.status, message: payload?.message || payload?.error?.message || 'Request failed', ...payload };
  return payload;
};

const apiClient = {
  get: (url, options = {}) => request(url, { ...options, method: 'GET' }),
  post: (url, data, options = {}) => request(url, { ...options, method: 'POST', body: data instanceof FormData ? data : JSON.stringify(data) }),
  patch: (url, data, options = {}) => request(url, { ...options, method: 'PATCH', body: data instanceof FormData ? data : JSON.stringify(data) }),
  put: (url, data, options = {}) => request(url, { ...options, method: 'PUT', body: data instanceof FormData ? data : JSON.stringify(data) }),
  delete: (url, options = {}) => request(url, { ...options, method: 'DELETE' })
};

export default apiClient;
