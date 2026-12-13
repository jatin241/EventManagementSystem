const API_BASE = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getUpcomingEvents: () => request('/api/events'),

  searchEvents: (params) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        if (key === 'startDate' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          query.append(key, new Date(`${value}T00:00:00`).toISOString());
        } else if (key === 'endDate' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          query.append(key, new Date(`${value}T23:59:59.999`).toISOString());
        } else {
          query.append(key, value);
        }
      }
    });
    const qs = query.toString();
    return request(qs ? `/api/events/search?${qs}` : '/api/events');
  },

  createEvent: (payload) =>
    request('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (id, payload) =>
    request(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEvent: (id) =>
    request(`/api/events/${id}`, {
      method: 'DELETE',
    }),

  addSeats: (id, seats) =>
    request(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),

  bookTickets: (id, tickets) =>
    request(`/api/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  getMyBookings: () => request('/api/bookings/me'),

  cancelBooking: (id) =>
    request(`/api/bookings/${id}/cancel`, {
      method: 'POST',
    }),
};
