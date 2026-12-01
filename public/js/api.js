export class ApiError extends Error {
  constructor(message, status, code, fieldErrors = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const err = payload?.error || {};
    throw new ApiError(
      err.message || `Request failed with status ${response.status}`,
      response.status,
      err.code || 'API_ERROR',
      err.fieldErrors || null
    );
  }

  return payload;
}

function toQueryString(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      sp.set(key, String(val).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  health: () => request('/health'),
  dashboard: () => request('/dashboard'),

  students: {
    list: (params) => request(`/students${toQueryString(params)}`),
    options: () => request('/students/options'),
    get: (id) => request(`/students/${id}`),
    create: (data) => request('/students', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/students/${id}`, { method: 'DELETE' }),
  },

  courses: {
    list: (params) => request(`/courses${toQueryString(params)}`),
    options: () => request('/courses/options'),
    get: (id) => request(`/courses/${id}`),
    create: (data) => request('/courses', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/courses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/courses/${id}`, { method: 'DELETE' }),
  },

  departments: {
    list: (params) => request(`/departments${toQueryString(params)}`),
    options: () => request('/departments/options'),
    get: (id) => request(`/departments/${id}`),
    create: (data) => request('/departments', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/departments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/departments/${id}`, { method: 'DELETE' }),
  },

  enrollments: {
    list: (params) => request(`/enrollments${toQueryString(params)}`),
    get: (id) => request(`/enrollments/${id}`),
    create: (data) => request('/enrollments', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/enrollments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/enrollments/${id}`, { method: 'DELETE' }),
  },

  auditLogs: {
    list: (params) => request(`/audit-logs${toQueryString(params)}`),
  },
};
