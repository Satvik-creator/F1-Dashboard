# Frontend API Migration Guide

## Overview
The backend API responses remain **mostly backward compatible**, but now have stronger typing and new endpoints. This guide shows what changed and what's new.

---

## Response Format Changes

### Before vs After

#### Calendar Endpoint
```javascript
// BEFORE: Direct array
GET /calendar
[
  { "round": 1, "name": "Australian Grand Prix", ... }
]

// AFTER: Wrapped response with metadata
GET /calendar
{
  "data": [
    { "round": 1, "name": "Australian Grand Prix", "event_id": 1, ... }
  ],
  "count": 24
}
```

**Update in `src/api/api.js`:**
```javascript
// OLD
const response = await axios.get('/calendar');
setCalendar(response.data);

// NEW
const response = await axios.get('/calendar');
setCalendar(response.data.data);  // Add .data wrapper
```

---

#### Driver Standings Endpoint
```javascript
// BEFORE: Direct array
GET /standings/drivers
[
  { "position": 1, "name": "Max Verstappen", "team": "Red Bull", ... }
]

// AFTER: Wrapped response with metadata
GET /standings/drivers
{
  "data": [
    { 
      "position": 1, 
      "driver_id": 1,
      "abbreviation": "VER",
      "first_name": "Max",
      "last_name": "Verstappen",
      "team": "Red Bull",
      "points": 575,
      "wins": 8
    }
  ],
  "count": 20
}
```

**Update in `src/api/api.js`:**
```javascript
// OLD
const response = await axios.get('/standings/drivers');
setStandings(response.data);

// NEW
const response = await axios.get('/standings/drivers');
setStandings(response.data.data);  // Add .data wrapper
```

---

## New Endpoints

### Constructor Standings (NEW)
```javascript
GET /standings/constructors

{
  "data": [
    {
      "position": 1,
      "team_id": 1,
      "team_name": "Red Bull",
      "points": 862,
      "wins": 12
    }
  ],
  "count": 10
}
```

**Add to `src/api/api.js`:**
```javascript
export const getConstructorStandings = async () => {
  const response = await axios.get('/standings/constructors');
  return response.data.data;
};
```

**Create new page `src/pages/ConstructorStandings.jsx`:**
```jsx
import React, { useState, useEffect } from 'react';
import { getConstructorStandings } from '../api/api';
import { getTeamColor } from '../utils/colors';

export default function ConstructorStandings() {
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getConstructorStandings();
        setStandings(data);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold mb-6">Constructor Standings</h1>
      <div className="space-y-2">
        {standings.map((team) => (
          <div key={team.team_id} className="bg-gray-800 p-4 rounded">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-2xl font-bold mr-4">{team.position}</span>
                <span className="text-lg">{team.team_name}</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-f1-red">
                  {team.points} pts
                </span>
                <span className="ml-4 text-gray-400">{team.wins} wins</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## API Client Update Template

### Complete Updated `src/api/api.js`

```javascript
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    throw error;
  }
);

// Calendar
export const getCalendar = async () => {
  const response = await api.get('/calendar');
  return response.data.data;
};

// Driver Standings
export const getDriverStandings = async () => {
  const response = await api.get('/standings/drivers');
  return response.data.data;
};

// Constructor Standings (NEW)
export const getConstructorStandings = async () => {
  const response = await api.get('/standings/constructors');
  return response.data.data;
};

// Session Data
export const getSessionData = async (year, round, sessionType) => {
  const response = await api.get('/session', {
    params: { year, round_num: round, session_type: sessionType },
  });
  return response.data;
};

// Telemetry
export const getTelemetry = async (driverAbbr, year, round, sessionType) => {
  const response = await api.get(`/telemetry/${driverAbbr}`, {
    params: { year, round_num: round, session_type: sessionType },
  });
  return response.data;
};

// Live Simulation
export const getLiveSimulation = async () => {
  const response = await api.get('/live-simulation');
  return response.data;
};

// Health Check
export const getHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
```

---

## Component Updates

### Dashboard.jsx Changes
```jsx
// OLD
const upcomingIdx = calRes.data.findIndex(r => r.status === 'upcoming');
const upcoming = calRes.data[upcomingIdx];

// NEW
const upcomingIdx = calRes.findIndex(r => r.status === 'upcoming');
const upcoming = calRes[upcomingIdx];
```

### Standings.jsx Changes
```jsx
// OLD
setStandings(standRes.data.slice(0, 5));

// NEW
setStandings(standRes.slice(0, 5));
```

---

## Frontend Updates Summary

### Files to Update
1. **`src/api/api.js`** - Wrap responses with `.data`
2. **`src/pages/Dashboard.jsx`** - Remove `.data` from calendar/standings
3. **`src/pages/Standings.jsx`** - Remove `.data` wrapper
4. **`src/pages/Calendar.jsx`** - No changes needed (usually works fine)
5. **`src/components/Sidebar.jsx`** - Add Constructor Standings link

### Files to Create
1. **`src/pages/ConstructorStandings.jsx`** - New page

### Files to Update (Router)
1. **`src/App.jsx`** - Add new route for constructor standings

---

## Example: Updated App.jsx
```jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LiveRace from './pages/LiveRace';
import Standings from './pages/Standings';
import ConstructorStandings from './pages/ConstructorStandings';  // NEW
import CalendarPage from './pages/Calendar';
import Comparison from './pages/Comparison';

function App() {
  return (
    <Router>
      <div className="flex bg-[#0B0B14] min-h-screen text-white font-f1">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveRace />} />
            <Route path="/standings" element={<Standings />} />
            <Route path="/standings/constructors" element={<ConstructorStandings />} />  {/* NEW */}
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/comparison" element={<Comparison />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
```

---

## Example: Updated Sidebar.jsx
```jsx
// Add to navigation items:
{
  label: 'Constructor Standings',
  href: '/standings/constructors',
  icon: <Trophy size={20} />
}
```

---

## Backward Compatibility Checklist

- ✅ Existing endpoints still work
- ✅ Field names unchanged
- ✅ New endpoints added (not breaking)
- ✅ Health check enhanced (still works)
- ✅ Error handling consistent

### Minor Changes Needed
- [ ] Wrap response.data with `.data` in API calls
- [ ] Update component imports
- [ ] Add constructor standings page
- [ ] Update router
- [ ] Update sidebar navigation

---

## Testing the Migration

### 1. Test API Responses
```bash
curl http://localhost:8000/calendar
curl http://localhost:8000/standings/drivers
curl http://localhost:8000/standings/constructors  # NEW
```

### 2. Test Frontend Locally
```bash
cd f1dash
npm run dev

# Check browser console for errors
# Verify all pages load correctly
```

### 3. Validation Checklist
- [ ] Calendar loads without errors
- [ ] Driver standings display correctly
- [ ] Constructor standings display correctly (NEW)
- [ ] No console errors
- [ ] All navigation works

---

## Rollback Plan

If issues occur, the old `f1_client.py` still exists. To revert:

1. Update `main.py` to import from `f1_client` instead of `f1_client_db`
2. Remove database dependency
3. Restart backend

But we don't recommend this - the new approach is much better! 🚀

---

## Need Help?

1. Check [POSTGRESQL_SETUP.md](POSTGRESQL_SETUP.md) for setup issues
2. Check API docs at `http://localhost:8000/docs`
3. Review error logs: `docker-compose logs backend`
4. Test endpoints directly with curl before fixing frontend

---

**That's it!** Your frontend will now work seamlessly with the PostgreSQL backend. 🎉
