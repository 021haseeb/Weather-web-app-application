import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cloud, Search, MapPin, Sun, Moon, User, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '../lib/utils';

const Header = ({ theme, toggleTheme, onToggleSidebar }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();
  const { user, signIn, signOut, loading } = useAuth();

  const handleSignIn = async () => {
    try {
      await signIn();
      setShowUserMenu(false);
    } catch (error) {
      console.error('Sign in failed:', error);
      // Show user-friendly error message
      if (error.code === 'auth/popup-closed-by-user') {
        alert('Sign-in was cancelled.');
      } else if (error.code === 'auth/popup-blocked') {
        alert('Popup was blocked. Please allow popups for this site.');
      } else if (error.code === 'auth/unauthorized-domain') {
        alert('This domain is not authorized. Please check Firebase Console settings.');
      } else if (error.code === 'auth/operation-not-allowed') {
        alert('Google Sign-In is not enabled. Please enable it in Firebase Console.');
      } else {
        alert(`Sign-in failed: ${error.message}`);
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setShowUserMenu(false);
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      try {
        const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
        const response = await fetch(
          `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(searchQuery)}&limit=5&appid=${API_KEY}`
        );
        const data = await response.json();

        if (data && data.length > 0) {
          const results = data.map((loc, index) => ({
            id: index + 1,
            name: loc.name,
            country: loc.country,
            state: loc.state || '',
            lat: loc.lat,
            lon: loc.lon,
          }));
          setSearchResults(results);
        } else {
          setSearchResults([{ id: 1, name: `No results for "${searchQuery}"`, disabled: true }]);
        }
      } catch (error) {
        console.error('Error fetching location data:', error);
        setSearchResults([{ id: 1, name: 'Search failed', disabled: true }]);
      }
    }
  };

  const selectLocation = (loc) => {
    if (loc.disabled) return;
    setSearchResults([]);
    setSearchQuery('');
    navigate('/', { state: { location: loc } });
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          navigate('/', { state: { location: { lat: position.coords.latitude, lon: position.coords.longitude, name: 'Current Location' } } });
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location.');
        }
      );
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
      <div className="px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Left Section */}
          <div className="flex items-center gap-2">
            {/* Hamburger menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 lg:hidden"
              onClick={onToggleSidebar}
              title="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Logo - hidden on desktop since sidebar has it */}
            <Link to="/" className="flex items-center space-x-2 font-semibold text-lg lg:hidden">
              <Cloud className="h-6 w-6 text-[var(--primary)]" />
              <span>WeatherAI</span>
            </Link>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-2">
            {/* Search */}
            <div className="relative">
              <form onSubmit={handleSearch} className="flex items-center">
                <Input
                  type="text"
                  placeholder="Search city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-32 sm:w-48 md:w-64 h-8 text-sm"
                />
                <Button type="submit" variant="ghost" size="icon" className="h-8 w-8 ml-1">
                  <Search className="h-4 w-4" />
                </Button>
              </form>

              {/* Search Results Dropdown */}
              {searchResults.length > 0 && (
                <div className="absolute top-full mt-2 w-64 right-0 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg overflow-hidden z-50">
                  {searchResults.map((result) => (
                    <div
                      key={result.id}
                      onClick={() => selectLocation(result)}
                      className={cn(
                        "px-4 py-3 flex items-center space-x-2 cursor-pointer hover:bg-[var(--accent)] transition-colors",
                        result.disabled && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      <MapPin className="h-4 w-4 text-[var(--muted-foreground)]" />
                      <span className="text-sm">{result.name}{result.state && `, ${result.state}`}{result.country && `, ${result.country}`}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Location Button */}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={getCurrentLocation} title="Current location">
              <MapPin className="h-4 w-4" />
            </Button>

            {/* Theme Toggle */}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleTheme} title="Toggle theme">
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>

            {/* User Auth */}
            {user ? (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full overflow-hidden"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </Button>

                {showUserMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowUserMenu(false)}
                    />
                    <div className="absolute top-full mt-2 right-0 w-56 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-[var(--border)]">
                        <p className="text-sm font-medium">{user.displayName || 'User'}</p>
                        <p className="text-xs text-[var(--muted-foreground)] truncate">{user.email}</p>
                      </div>
                      <button
                        onClick={handleSignOut}
                        disabled={loading}
                        className="w-full px-4 py-3 flex items-center space-x-2 text-sm hover:bg-[var(--accent)] transition-colors text-[var(--destructive)]"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Button variant="default" size="sm" onClick={handleSignIn} disabled={loading} className="h-8">
                Sign In
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
