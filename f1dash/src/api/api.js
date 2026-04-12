import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const getCalendar = () => api.get('/calendar');
export const getDriverStandings = () => api.get('/standings/drivers');

export const getSessionInfo = (year, round, session) => {
  const params = new URLSearchParams();
  if (year) params.append('year', year);
  if (round) params.append('round_num', round);
  if (session) params.append('session_type', session);
  return api.get(`/session?${params.toString()}`);
};

export const getTelemetry = (driver, year, round, session) => {
  const params = new URLSearchParams();
  if (year) params.append('year', year);
  if (round) params.append('round_num', round);
  if (session) params.append('session_type', session);
  return api.get(`/telemetry/${driver}?${params.toString()}`);
};

export const getLiveSimulation = () => api.get('/live-simulation');

export default api;
