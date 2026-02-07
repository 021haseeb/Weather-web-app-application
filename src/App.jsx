import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import CurrentWeather from './components/CurrentWeather';
import Forecast from './components/Forecast';
import WeatherMap from './components/WeatherMap';
import Alerts from './components/Alerts';
import AIInsights from './components/AIInsights';
import Chatbot from './components/Chatbot';
import Settings from './components/Settings';
import Favorites from './components/Favorites';
import ErrorBoundary from './components/ErrorBoundary';
import TimeMachine from './components/TimeMachine';
import HealthDashboard from './components/HealthDashboard';
import CityComparison from './components/CityComparison';
import WidgetsDashboard from './components/WidgetsDashboard';
import SocialFeed from './components/social/SocialFeed';
import { AuthProvider, useAuth } from './context/AuthContext';
import { saveFavoriteLocation, getFavoriteLocations, deleteFavoriteLocation, saveUserSettings, getUserSettings } from './firebase';
import './App.css';

// Inner component that can use useLocation hook
function AppContent({ theme, setTheme, unit, setUnit, language, setLanguage, favorites, setFavorites, currentLocation, setCurrentLocation, locationError, setLocationError }) {
  const location = useLocation();
  const { user } = useAuth();

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('weatherapp-sidebar-collapsed');
    return saved === 'true';
  });

  // Persist sidebar collapsed state
  useEffect(() => {
    localStorage.setItem('weatherapp-sidebar-collapsed', sidebarCollapsed);
  }, [sidebarCollapsed]);

  // Close mobile sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Listen for navigation state changes (from search)
  useEffect(() => {
    if (location.state?.location) {
      setCurrentLocation({
        lat: location.state.location.lat,
        lon: location.state.location.lon,
        name: location.state.location.name,
        country: location.state.location.country || ''
      });
      setLocationError(null);
      // Clear the state to prevent re-applying on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Load favorites from Firebase when user logs in
  useEffect(() => {
    const loadUserFavorites = async () => {
      if (user) {
        try {
          const firebaseFavorites = await getFavoriteLocations(user.uid);
          // Transform Firebase format to app format
          const formattedFavorites = firebaseFavorites.map(fav => ({
            id: fav.id,
            name: fav.location.name,
            country: fav.location.country,
            state: fav.location.state || '',
            coord: fav.location.coord
          }));
          setFavorites(formattedFavorites);
        } catch (error) {
          console.error('Error loading favorites from Firebase:', error);
          // Fall back to localStorage
          const saved = localStorage.getItem('weatherapp-favorites');
          if (saved) setFavorites(JSON.parse(saved));
        }
      }
    };
    loadUserFavorites();
  }, [user]);

  // Load user settings from Firebase when user logs in
  useEffect(() => {
    const loadUserSettings = async () => {
      if (user) {
        try {
          const settings = await getUserSettings(user.uid);
          if (settings) {
            if (settings.theme) setTheme(settings.theme);
            if (settings.unit) setUnit(settings.unit);
            if (settings.language) setLanguage(settings.language);
          }
        } catch (error) {
          console.error('Error loading settings from Firebase:', error);
        }
      }
    };
    loadUserSettings();
  }, [user]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('weatherapp-theme', newTheme);
    // Save to Firebase if logged in
    if (user) {
      saveUserSettings(user.uid, { theme: newTheme, unit, language }).catch(console.error);
    }
  };

  const addFavorite = async (locationData) => {
    const newFav = { ...locationData, id: locationData.id || Date.now() };
    const newFavorites = [...favorites, newFav];
    setFavorites(newFavorites);
    localStorage.setItem('weatherapp-favorites', JSON.stringify(newFavorites));

    // Save to Firebase if logged in
    if (user) {
      try {
        const docId = await saveFavoriteLocation(user.uid, {
          name: newFav.name,
          country: newFav.country,
          state: newFav.state || '',
          coord: newFav.coord
        });
        // Update the favorite with Firebase document ID
        const updatedFavorites = newFavorites.map(f =>
          f.id === newFav.id ? { ...f, firebaseId: docId } : f
        );
        setFavorites(updatedFavorites);
        localStorage.setItem('weatherapp-favorites', JSON.stringify(updatedFavorites));
      } catch (error) {
        console.error('Error saving favorite to Firebase:', error);
      }
    }
  };

  const removeFavorite = async (id) => {
    const favoriteToRemove = favorites.find(fav => fav.id === id);
    const newFavorites = favorites.filter(fav => fav.id !== id);
    setFavorites(newFavorites);
    localStorage.setItem('weatherapp-favorites', JSON.stringify(newFavorites));

    // Remove from Firebase if logged in
    if (user && favoriteToRemove?.firebaseId) {
      try {
        await deleteFavoriteLocation(favoriteToRemove.firebaseId);
      } catch (error) {
        console.error('Error removing favorite from Firebase:', error);
      }
    }
  };

  return (
    <div className={`min-h-screen transition-theme ${theme === 'dark' ? 'dark' : ''}`}>
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main content area with sidebar offset */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <Header
          theme={theme}
          toggleTheme={toggleTheme}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />
        {locationError && (
          <div className="bg-blue-500 text-white px-4 py-3 flex justify-between items-center text-sm">
            <span>{locationError}</span>
            <button onClick={() => setLocationError(null)} className="text-white/80 hover:text-white text-xl px-2">&times;</button>
          </div>
        )}
        <main className="max-w-7xl mx-auto px-4 py-6">
        <Routes>
          <Route
            path="/"
            element={
              <CurrentWeather
                location={currentLocation}
                unit={unit}
                language={language}
                addFavorite={addFavorite}
                removeFavorite={removeFavorite}
                favorites={favorites}
              />
            }
          />
          <Route
            path="/forecast"
            element={
              <Forecast
                location={currentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/map"
            element={
              <WeatherMap
                location={currentLocation}
              />
            }
          />
          <Route
            path="/alerts"
            element={
              <Alerts
                location={currentLocation}
                language={language}
              />
            }
          />
          <Route
            path="/ai-insights"
            element={
              <AIInsights
                location={currentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/chatbot"
            element={
              <Chatbot
                language={language}
              />
            }
          />
          <Route
            path="/settings"
            element={
              <Settings
                theme={theme}
                toggleTheme={toggleTheme}
                unit={unit}
                setUnit={setUnit}
                language={language}
                setLanguage={setLanguage}
              />
            }
          />
          <Route
            path="/favorites"
            element={
              <Favorites
                favorites={favorites}
                addFavorite={addFavorite}
                removeFavorite={removeFavorite}
                setLocation={setCurrentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/time-machine"
            element={
              <TimeMachine
                location={currentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/health"
            element={
              <HealthDashboard
                location={currentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/compare"
            element={
              <CityComparison
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/dashboard"
            element={
              <WidgetsDashboard
                location={currentLocation}
                unit={unit}
                language={language}
              />
            }
          />
          <Route
            path="/community"
            element={
              <SocialFeed
                location={currentLocation}
                unit={unit}
              />
            }
          />
        </Routes>
        </main>
        <Chatbot language={language} />
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState(() => {
    // Check for saved theme preference, otherwise use system preference
    const savedTheme = localStorage.getItem('weatherapp-theme');
    if (savedTheme) return savedTheme;
    // Auto-detect system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });
  const [unit, setUnit] = useState(() => localStorage.getItem('weatherapp-unit') || 'metric');
  const [language, setLanguage] = useState(() => localStorage.getItem('weatherapp-language') || 'en');
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('weatherapp-favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);

  // Listen for system theme changes (auto theme)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      const savedTheme = localStorage.getItem('weatherapp-theme');
      // Only auto-switch if user hasn't set a preference
      if (!savedTheme) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Persist settings to localStorage
  useEffect(() => {
    localStorage.setItem('weatherapp-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('weatherapp-unit', unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem('weatherapp-language', language);
  }, [language]);

  useEffect(() => {
    // Get user's location on app start
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            name: 'Your Location'
          });
          setLocationError(null);
        },
        (error) => {
          console.error('Error getting location:', error);
          let errorMessage = '';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Click the location icon in your browser\'s URL bar to allow.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location unavailable. Using default location.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out. Using default location.';
              break;
            default:
              errorMessage = 'Unable to get your location. Using default location.';
          }
          setLocationError(errorMessage);
          // Set default location to Lahore
          setCurrentLocation({
            lat: 31.5497,
            lon: 74.3436,
            name: 'Lahore',
            country: 'PK'
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      setLocationError('Geolocation not supported by your browser.');
      setCurrentLocation({
        lat: 31.5497,
        lon: 74.3436,
        name: 'Lahore',
        country: 'PK'
      });
    }
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <AppContent
            theme={theme}
            setTheme={setTheme}
            unit={unit}
            setUnit={setUnit}
            language={language}
            setLanguage={setLanguage}
            favorites={favorites}
            setFavorites={setFavorites}
            currentLocation={currentLocation}
            setCurrentLocation={setCurrentLocation}
            locationError={locationError}
            setLocationError={setLocationError}
          />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
