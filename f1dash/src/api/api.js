import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const getCalendar = () => api.get('/calendar');
export const getDriverStandings = () => api.get('/standings/drivers');
export const getSessionInfo = (year, round, session) => api.get(`/session?year=${year}&round_num=${round}&session_type=${session}`);
export const getTelemetry = (driver, year, round, session) => api.get(`/telemetry/${driver}?year=${year}&round_num=${round}&session_type=${session}`);
export const getLiveSimulation = () => api.get('/live-simulation');

export default api;
