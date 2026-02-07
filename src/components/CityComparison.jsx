import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, Plus, X, RefreshCw, Sun, Cloud, CloudRain, Snowflake, Zap, CloudFog, Thermometer, Droplets, Wind, ArrowUpDown, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

const CityComparison = ({ unit, language }) => {
  const [cities, setCities] = useState([]);
  const [weatherData, setWeatherData] = useState({});
  const [loading, setLoading] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;

  // Get weather icon
  const getWeatherIcon = (weatherId, size = "h-8 w-8") => {
    if (weatherId >= 200 && weatherId < 300) return <Zap className={`${size} text-yellow-500`} />;
    if (weatherId >= 300 && weatherId < 600) return <CloudRain className={`${size} text-blue-500`} />;
    if (weatherId >= 600 && weatherId < 700) return <Snowflake className={`${size} text-blue-300`} />;
    if (weatherId >= 700 && weatherId < 800) return <CloudFog className={`${size} text-gray-500`} />;
    if (weatherId === 800) return <Sun className={`${size} text-yellow-500`} />;
    return <Cloud className={`${size} text-gray-500`} />;
  };

  // Search for cities
  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    try {
      const response = await axios.get(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(searchQuery)}&limit=5&appid=${API_KEY}`
      );

      const results = response.data.map((loc, index) => ({
        id: `${loc.lat}-${loc.lon}`,
        name: loc.name,
        country: loc.country,
        state: loc.state || '',
        lat: loc.lat,
        lon: loc.lon,
      }));

      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Add city to comparison
  const addCity = async (city) => {
    if (cities.some(c => c.id === city.id)) return;
    if (cities.length >= 5) {
      alert('Maximum 5 cities can be compared at once');
      return;
    }

    setCities([...cities, city]);
    setSearchQuery('');
    setSearchResults([]);

    // Fetch weather for new city
    fetchWeatherForCity(city);
  };

  // Remove city from comparison
  const removeCity = (cityId) => {
    setCities(cities.filter(c => c.id !== cityId));
    const newWeatherData = { ...weatherData };
    delete newWeatherData[cityId];
    setWeatherData(newWeatherData);
  };

  // Fetch weather for a single city
  const fetchWeatherForCity = async (city) => {
    setLoading(prev => ({ ...prev, [city.id]: true }));

    try {
      const units = unit === 'metric' ? 'metric' : 'imperial';
      const [weatherResponse, airQualityResponse] = await Promise.all([
        axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&appid=${API_KEY}&units=${units}`),
        axios.get(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${city.lat}&lon=${city.lon}&appid=${API_KEY}`)
      ]);

      setWeatherData(prev => ({
        ...prev,
        [city.id]: {
          ...weatherResponse.data,
          aqi: airQualityResponse.data.list[0]?.main?.aqi || 1,
        }
      }));
    } catch (err) {
      console.error(`Weather error for ${city.name}:`, err);
    } finally {
      setLoading(prev => ({ ...prev, [city.id]: false }));
    }
  };

  // Refresh all cities
  const refreshAll = () => {
    cities.forEach(city => fetchWeatherForCity(city));
  };

  // Refresh on unit change
  useEffect(() => {
    if (cities.length > 0) {
      refreshAll();
    }
  }, [unit]);

  // Sort cities
  const getSortedCities = () => {
    return [...cities].sort((a, b) => {
      const dataA = weatherData[a.id];
      const dataB = weatherData[b.id];

      if (!dataA || !dataB) return 0;

      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'temp':
          comparison = dataA.main.temp - dataB.main.temp;
          break;
        case 'humidity':
          comparison = dataA.main.humidity - dataB.main.humidity;
          break;
        case 'wind':
          comparison = dataA.wind.speed - dataB.wind.speed;
          break;
        case 'aqi':
          comparison = dataA.aqi - dataB.aqi;
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  };

  // Get temperature color
  const getTempColor = (temp) => {
    const tempC = unit === 'imperial' ? (temp - 32) * 5/9 : temp;
    if (tempC >= 35) return 'text-red-600';
    if (tempC >= 25) return 'text-orange-500';
    if (tempC >= 15) return 'text-green-500';
    if (tempC >= 5) return 'text-blue-400';
    return 'text-blue-600';
  };

  // Get AQI info
  const getAqiInfo = (aqi) => {
    const info = [
      { label: 'Good', color: 'bg-green-500' },
      { label: 'Fair', color: 'bg-yellow-500' },
      { label: 'Moderate', color: 'bg-orange-500' },
      { label: 'Poor', color: 'bg-red-500' },
      { label: 'Very Poor', color: 'bg-purple-500' },
    ];
    return info[aqi - 1] || { label: 'Unknown', color: 'bg-gray-500' };
  };

  // Find best/worst for highlighting
  const getExtremes = () => {
    if (cities.length < 2) return {};

    const temps = cities.map(c => weatherData[c.id]?.main?.temp).filter(Boolean);
    const humidities = cities.map(c => weatherData[c.id]?.main?.humidity).filter(Boolean);

    return {
      warmest: Math.max(...temps),
      coldest: Math.min(...temps),
      mostHumid: Math.max(...humidities),
      leastHumid: Math.min(...humidities),
    };
  };

  const extremes = getExtremes();

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-6 w-6 text-blue-500" />
            Multi-City Comparison
          </CardTitle>
          <p className="text-sm text-[var(--muted-foreground)]">
            Compare weather conditions across multiple cities
          </p>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="Search for a city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
              {searchLoading && (
                <RefreshCw className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-[var(--muted-foreground)]" />
              )}
            </div>
            <Button type="submit" disabled={searchLoading}>
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mb-4 p-2 border border-[var(--border)] rounded-lg">
              {searchResults.map((result) => (
                <button
                  key={result.id}
                  onClick={() => addCity(result)}
                  disabled={cities.some(c => c.id === result.id)}
                  className={cn(
                    "w-full px-3 py-2 flex items-center justify-between hover:bg-[var(--secondary)] rounded-md transition-colors",
                    cities.some(c => c.id === result.id) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[var(--muted-foreground)]" />
                    <span>{result.name}</span>
                    {result.state && <span className="text-[var(--muted-foreground)]">, {result.state}</span>}
                    <span className="text-[var(--muted-foreground)]">, {result.country}</span>
                  </div>
                  {cities.some(c => c.id === result.id) ? (
                    <Badge variant="outline">Added</Badge>
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Selected Cities Tags */}
          {cities.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {cities.map(city => (
                <Badge key={city.id} variant="secondary" className="flex items-center gap-1">
                  {city.name}, {city.country}
                  <button onClick={() => removeCity(city.id)} className="ml-1 hover:text-red-500">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {cities.length > 0 && (
                <Button variant="ghost" size="sm" onClick={refreshAll}>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Refresh All
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Empty State */}
      {cities.length === 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <MapPin className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4" />
            <p className="text-[var(--muted-foreground)]">Search and add cities to compare their weather</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">You can compare up to 5 cities</p>
          </CardContent>
        </Card>
      )}

      {/* Sort Controls */}
      {cities.length > 1 && (
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-sm text-[var(--muted-foreground)]">Sort by:</span>
          {['name', 'temp', 'humidity', 'wind', 'aqi'].map((option) => (
            <Button
              key={option}
              variant={sortBy === option ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                if (sortBy === option) {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy(option);
                  setSortOrder('asc');
                }
              }}
            >
              {option.charAt(0).toUpperCase() + option.slice(1)}
              {sortBy === option && (
                <ArrowUpDown className={cn("h-3 w-3 ml-1", sortOrder === 'desc' && "rotate-180")} />
              )}
            </Button>
          ))}
        </div>
      )}

      {/* Comparison Grid */}
      {cities.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {getSortedCities().map((city) => {
            const data = weatherData[city.id];
            const isLoading = loading[city.id];

            return (
              <Card key={city.id} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[var(--primary)]" />
                      {city.name}
                    </CardTitle>
                    <Button variant="ghost" size="icon" onClick={() => removeCity(city.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)]">{city.country}</p>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <RefreshCw className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
                    </div>
                  ) : data ? (
                    <div className="space-y-4">
                      {/* Main Weather */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getWeatherIcon(data.weather[0].id)}
                          <div>
                            <p className={cn("text-3xl font-bold", getTempColor(data.main.temp))}>
                              {Math.round(data.main.temp)}°{unit === 'metric' ? 'C' : 'F'}
                            </p>
                            <p className="text-xs text-[var(--muted-foreground)] capitalize">
                              {data.weather[0].description}
                            </p>
                          </div>
                        </div>
                        {extremes.warmest === data.main.temp && (
                          <Badge className="bg-red-500">Warmest</Badge>
                        )}
                        {extremes.coldest === data.main.temp && (
                          <Badge className="bg-blue-500">Coldest</Badge>
                        )}
                      </div>

                      {/* Details */}
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Thermometer className="h-4 w-4 text-orange-500" />
                          <span>Feels {Math.round(data.main.feels_like)}°</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Droplets className="h-4 w-4 text-blue-500" />
                          <span>{data.main.humidity}%</span>
                          {extremes.mostHumid === data.main.humidity && (
                            <Badge variant="outline" className="text-xs px-1">Most</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Wind className="h-4 w-4 text-[var(--muted-foreground)]" />
                          <span>{data.wind.speed} {unit === 'metric' ? 'm/s' : 'mph'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={cn("h-3 w-3 rounded-full", getAqiInfo(data.aqi).color)} />
                          <span>{getAqiInfo(data.aqi).label}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[var(--muted-foreground)] text-center">Failed to load</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Comparison Table (for 2+ cities) */}
      {cities.length >= 2 && Object.keys(weatherData).length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="text-left py-2 px-3">City</th>
                    <th className="text-center py-2 px-3">Temp</th>
                    <th className="text-center py-2 px-3">Feels Like</th>
                    <th className="text-center py-2 px-3">Humidity</th>
                    <th className="text-center py-2 px-3">Wind</th>
                    <th className="text-center py-2 px-3">Conditions</th>
                  </tr>
                </thead>
                <tbody>
                  {getSortedCities().map((city) => {
                    const data = weatherData[city.id];
                    if (!data) return null;

                    return (
                      <tr key={city.id} className="border-b border-[var(--border)]/50 hover:bg-[var(--secondary)]/30">
                        <td className="py-3 px-3 font-medium">
                          {city.name}, {city.country}
                        </td>
                        <td className={cn("py-3 px-3 text-center font-bold", getTempColor(data.main.temp))}>
                          {Math.round(data.main.temp)}°{unit === 'metric' ? 'C' : 'F'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {Math.round(data.main.feels_like)}°
                        </td>
                        <td className="py-3 px-3 text-center">
                          {data.main.humidity}%
                        </td>
                        <td className="py-3 px-3 text-center">
                          {data.wind.speed} {unit === 'metric' ? 'm/s' : 'mph'}
                        </td>
                        <td className="py-3 px-3 text-center capitalize">
                          {data.weather[0].description}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CityComparison;
