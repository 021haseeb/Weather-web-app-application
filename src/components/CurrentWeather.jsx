import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MapPin, Heart, Wind, Droplets, Eye, Gauge, Sun, Cloud, CloudRain, Snowflake, Zap, CloudFog, Thermometer, Compass, RefreshCw, Share2, Download, Clock, TrendingUp, TrendingDown, Minus, Bell, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

// Comfort Score calculation utility
const calculateComfortScore = (weatherData, unit) => {
  if (!weatherData) return { score: 0, label: 'Unknown', factors: [] };

  const temp = weatherData.main.temp;
  const humidity = weatherData.main.humidity;
  const windSpeed = weatherData.wind.speed;
  const aqi = weatherData.airQuality?.aqi || 1;

  // Convert to Celsius for calculation if imperial
  const tempC = unit === 'imperial' ? (temp - 32) * 5/9 : temp;
  const windSpeedMs = unit === 'imperial' ? windSpeed * 0.447 : windSpeed;

  const factors = [];
  let totalScore = 0;

  // Temperature score (ideal: 20-24°C) - 40 points max
  let tempScore;
  if (tempC >= 20 && tempC <= 24) {
    tempScore = 40;
    factors.push({ name: 'Temperature', score: 'Ideal', positive: true });
  } else if (tempC >= 15 && tempC <= 28) {
    tempScore = 30;
    factors.push({ name: 'Temperature', score: 'Good', positive: true });
  } else if (tempC >= 10 && tempC <= 32) {
    tempScore = 20;
    factors.push({ name: 'Temperature', score: 'Moderate', positive: false });
  } else {
    tempScore = 10;
    factors.push({ name: 'Temperature', score: 'Extreme', positive: false });
  }
  totalScore += tempScore;

  // Humidity score (ideal: 40-60%) - 25 points max
  let humidityScore;
  if (humidity >= 40 && humidity <= 60) {
    humidityScore = 25;
    factors.push({ name: 'Humidity', score: 'Comfortable', positive: true });
  } else if (humidity >= 30 && humidity <= 70) {
    humidityScore = 18;
    factors.push({ name: 'Humidity', score: 'Acceptable', positive: true });
  } else {
    humidityScore = 8;
    factors.push({ name: 'Humidity', score: humidity < 30 ? 'Too Dry' : 'Too Humid', positive: false });
  }
  totalScore += humidityScore;

  // Wind score (ideal: < 5 m/s) - 20 points max
  let windScore;
  if (windSpeedMs < 3) {
    windScore = 20;
    factors.push({ name: 'Wind', score: 'Calm', positive: true });
  } else if (windSpeedMs < 8) {
    windScore = 15;
    factors.push({ name: 'Wind', score: 'Light Breeze', positive: true });
  } else if (windSpeedMs < 14) {
    windScore = 8;
    factors.push({ name: 'Wind', score: 'Windy', positive: false });
  } else {
    windScore = 3;
    factors.push({ name: 'Wind', score: 'Very Windy', positive: false });
  }
  totalScore += windScore;

  // Air Quality score - 15 points max
  let aqiScore;
  if (aqi === 1) {
    aqiScore = 15;
    factors.push({ name: 'Air Quality', score: 'Good', positive: true });
  } else if (aqi === 2) {
    aqiScore = 12;
    factors.push({ name: 'Air Quality', score: 'Fair', positive: true });
  } else if (aqi === 3) {
    aqiScore = 8;
    factors.push({ name: 'Air Quality', score: 'Moderate', positive: false });
  } else {
    aqiScore = 3;
    factors.push({ name: 'Air Quality', score: 'Poor', positive: false });
  }
  totalScore += aqiScore;

  // Determine label
  let label;
  if (totalScore >= 85) label = 'Excellent';
  else if (totalScore >= 70) label = 'Very Good';
  else if (totalScore >= 55) label = 'Good';
  else if (totalScore >= 40) label = 'Fair';
  else if (totalScore >= 25) label = 'Poor';
  else label = 'Very Poor';

  return { score: totalScore, label, factors };
};

// Get comfort score color
const getComfortColor = (score) => {
  if (score >= 85) return 'text-green-500';
  if (score >= 70) return 'text-emerald-500';
  if (score >= 55) return 'text-yellow-500';
  if (score >= 40) return 'text-orange-500';
  return 'text-red-500';
};

const getComfortBgColor = (score) => {
  if (score >= 85) return 'bg-green-500';
  if (score >= 70) return 'bg-emerald-500';
  if (score >= 55) return 'bg-yellow-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-red-500';
};

const CurrentWeather = ({ location, unit, language, addFavorite, removeFavorite, favorites }) => {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Weather Changelog state
  const [weatherChanges, setWeatherChanges] = useState([]);
  const [previousWeather, setPreviousWeather] = useState(null);

  // Sunrise/Sunset Timer state
  const [sunTimer, setSunTimer] = useState({ type: null, timeLeft: '', isGoldenHour: false });

  // Share feature state
  const [isSharing, setIsSharing] = useState(false);
  const weatherCardRef = useRef(null);

  useEffect(() => {
    if (location) fetchWeatherData();
  }, [location, unit]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sunrise/Sunset timer calculation
  useEffect(() => {
    if (!weatherData?.sys) return;

    const updateSunTimer = () => {
      const now = Date.now();
      const sunrise = weatherData.sys.sunrise * 1000;
      const sunset = weatherData.sys.sunset * 1000;

      // Calculate next sunrise (might be tomorrow)
      let nextSunrise = sunrise;
      if (now > sunrise) {
        nextSunrise = sunrise + 24 * 60 * 60 * 1000; // Add 24 hours
      }

      // Determine which event is next
      let targetTime, eventType;
      if (now < sunrise) {
        targetTime = sunrise;
        eventType = 'sunrise';
      } else if (now < sunset) {
        targetTime = sunset;
        eventType = 'sunset';
      } else {
        targetTime = nextSunrise;
        eventType = 'sunrise';
      }

      const diff = targetTime - now;
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      // Golden hour check (1 hour before/after sunrise or sunset)
      const isGoldenHour =
        (now >= sunrise - 60 * 60 * 1000 && now <= sunrise + 60 * 60 * 1000) ||
        (now >= sunset - 60 * 60 * 1000 && now <= sunset + 60 * 60 * 1000);

      setSunTimer({
        type: eventType,
        timeLeft: `${hours}h ${minutes}m ${seconds}s`,
        isGoldenHour,
        targetTime: new Date(targetTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      });
    };

    updateSunTimer();
    const interval = setInterval(updateSunTimer, 1000);
    return () => clearInterval(interval);
  }, [weatherData?.sys]);

  // Load weather changelog from localStorage
  useEffect(() => {
    const savedChanges = localStorage.getItem('weather-changelog');
    if (savedChanges) {
      setWeatherChanges(JSON.parse(savedChanges).slice(0, 10)); // Keep last 10 changes
    }
  }, []);

  // Detect weather changes
  const detectWeatherChanges = (newData, oldData) => {
    if (!oldData || !newData) return [];
    const changes = [];
    const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    // Temperature change
    const tempDiff = Math.round(newData.main.temp) - Math.round(oldData.main.temp);
    if (Math.abs(tempDiff) >= 1) {
      changes.push({
        id: Date.now(),
        time: now,
        type: 'temperature',
        message: `Temperature ${tempDiff > 0 ? 'rose' : 'dropped'} by ${Math.abs(tempDiff)}°`,
        direction: tempDiff > 0 ? 'up' : 'down'
      });
    }

    // Weather condition change
    if (newData.weather[0].main !== oldData.weather[0].main) {
      changes.push({
        id: Date.now() + 1,
        time: now,
        type: 'condition',
        message: `Weather changed from ${oldData.weather[0].main} to ${newData.weather[0].main}`,
        direction: 'neutral'
      });
    }

    // Wind speed change
    const windDiff = newData.wind.speed - oldData.wind.speed;
    if (Math.abs(windDiff) >= 2) {
      changes.push({
        id: Date.now() + 2,
        time: now,
        type: 'wind',
        message: `Wind ${windDiff > 0 ? 'increased' : 'decreased'} to ${newData.wind.speed.toFixed(1)} ${unit === 'metric' ? 'm/s' : 'mph'}`,
        direction: windDiff > 0 ? 'up' : 'down'
      });
    }

    // Humidity change
    const humidityDiff = newData.main.humidity - oldData.main.humidity;
    if (Math.abs(humidityDiff) >= 10) {
      changes.push({
        id: Date.now() + 3,
        time: now,
        type: 'humidity',
        message: `Humidity ${humidityDiff > 0 ? 'increased' : 'decreased'} to ${newData.main.humidity}%`,
        direction: humidityDiff > 0 ? 'up' : 'down'
      });
    }

    return changes;
  };

  // Share weather card as image
  const shareWeatherCard = async () => {
    setIsSharing(true);
    try {
      // Create a canvas with weather data
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');

      // Background gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, 400);
      gradient.addColorStop(0, '#1e3a5f');
      gradient.addColorStop(1, '#0f172a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 600, 400);

      // Weather info
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px system-ui';
      ctx.fillText(`${weatherData.name}, ${weatherData.country}`, 40, 60);

      ctx.font = 'bold 72px system-ui';
      ctx.fillText(`${Math.round(weatherData.main.temp)}°${unit === 'metric' ? 'C' : 'F'}`, 40, 160);

      ctx.font = '24px system-ui';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(weatherData.weather[0].description, 40, 200);

      ctx.font = '18px system-ui';
      ctx.fillStyle = '#64748b';
      ctx.fillText(`Feels like ${Math.round(weatherData.main.feels_like)}°`, 40, 240);
      ctx.fillText(`Humidity: ${weatherData.main.humidity}%  |  Wind: ${weatherData.wind.speed} ${unit === 'metric' ? 'm/s' : 'mph'}`, 40, 270);

      const comfort = calculateComfortScore(weatherData, unit);
      ctx.font = 'bold 20px system-ui';
      ctx.fillStyle = comfort.score >= 70 ? '#22c55e' : comfort.score >= 40 ? '#f59e0b' : '#ef4444';
      ctx.fillText(`Comfort Score: ${comfort.score}/100 - ${comfort.label}`, 40, 320);

      ctx.font = '14px system-ui';
      ctx.fillStyle = '#475569';
      ctx.fillText('Generated by WeatherAI', 40, 370);
      ctx.fillText(new Date().toLocaleString(), 400, 370);

      // Convert to blob and share
      canvas.toBlob(async (blob) => {
        const file = new File([blob], 'weather.png', { type: 'image/png' });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Weather in ${weatherData.name}`,
            text: `Current weather: ${Math.round(weatherData.main.temp)}°${unit === 'metric' ? 'C' : 'F'}, ${weatherData.weather[0].description}`,
            files: [file]
          });
        } else {
          // Fallback: download the image
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `weather-${weatherData.name.toLowerCase()}.png`;
          a.click();
          URL.revokeObjectURL(url);
        }
      }, 'image/png');
    } catch (err) {
      console.error('Share failed:', err);
    } finally {
      setIsSharing(false);
    }
  };

  const fetchWeatherData = async () => {
    setLoading(true);
    setError(null);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const lat = location?.lat || 40.7128;
      const lon = location?.lon || -74.0060;
      const units = unit === 'metric' ? 'metric' : 'imperial';

      const [weatherResponse, airQualityResponse] = await Promise.all([
        axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`),
        axios.get(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
      ]);

      const newWeatherData = {
        ...weatherResponse.data,
        country: weatherResponse.data.sys.country,
        coord: { lat, lon },
        airQuality: {
          aqi: airQualityResponse.data.list[0]?.main?.aqi || 1,
        }
      };

      // Detect weather changes
      const savedPrevious = localStorage.getItem('previous-weather');
      if (savedPrevious) {
        const prevData = JSON.parse(savedPrevious);
        // Only compare if same location
        if (prevData.name === newWeatherData.name) {
          const changes = detectWeatherChanges(newWeatherData, prevData);
          if (changes.length > 0) {
            const updatedChanges = [...changes, ...weatherChanges].slice(0, 10);
            setWeatherChanges(updatedChanges);
            localStorage.setItem('weather-changelog', JSON.stringify(updatedChanges));
          }
        }
      }

      // Save current as previous for next comparison
      localStorage.setItem('previous-weather', JSON.stringify(newWeatherData));
      setPreviousWeather(newWeatherData);

      setWeatherData(newWeatherData);
    } catch (err) {
      console.error('Weather API Error:', err);
      setError('Failed to fetch weather data');
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (weatherId) => {
    if (weatherId >= 200 && weatherId < 300) return <Zap className="h-16 w-16 text-yellow-500" />;
    if (weatherId >= 300 && weatherId < 600) return <CloudRain className="h-16 w-16 text-blue-500" />;
    if (weatherId >= 600 && weatherId < 700) return <Snowflake className="h-16 w-16 text-blue-300" />;
    if (weatherId >= 700 && weatherId < 800) return <CloudFog className="h-16 w-16 text-gray-500" />;
    if (weatherId === 800) return <Sun className="h-16 w-16 text-yellow-500" />;
    return <Cloud className="h-16 w-16 text-gray-500" />;
  };

  const getAqiLabel = (aqi) => {
    const labels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    return labels[aqi - 1] || 'Unknown';
  };

  const getAqiColor = (aqi) => {
    const colors = ['bg-green-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500', 'bg-purple-500'];
    return colors[aqi - 1] || 'bg-gray-500';
  };

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return directions[Math.round(degrees / 22.5) % 16];
  };

  const isFavorite = favorites?.some(fav => fav.name === weatherData?.name);

  const handleFavoriteToggle = () => {
    if (weatherData) {
      if (isFavorite) {
        const fav = favorites.find(f => f.name === weatherData.name);
        if (fav) removeFavorite(fav.id);
      } else {
        addFavorite({
          id: Date.now(),
          name: weatherData.name,
          country: weatherData.country,
          coord: weatherData.coord
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-[var(--muted-foreground)]" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <p className="text-[var(--destructive)] mb-4">{error}</p>
          <Button onClick={fetchWeatherData}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  if (!weatherData) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <MapPin className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4" />
          <p className="text-[var(--muted-foreground)]">Select a location to view weather</p>
        </CardContent>
      </Card>
    );
  }

  const comfortScore = calculateComfortScore(weatherData, unit);

  return (
    <div className="space-y-6">
      {/* Main Weather Card */}
      <Card ref={weatherCardRef}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="h-5 w-5 text-[var(--primary)]" />
              <CardTitle className="text-xl">{weatherData.name}, {weatherData.country}</CardTitle>
            </div>
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={shareWeatherCard}
                disabled={isSharing}
                title="Share weather"
              >
                {isSharing ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleFavoriteToggle}
                className={cn(isFavorite && "text-red-500")}
              >
                <Heart className={cn("h-5 w-5", isFavorite && "fill-current")} />
              </Button>
            </div>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            {' • '}
            {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {getWeatherIcon(weatherData.weather[0].id)}
              <div>
                <p className="text-5xl font-bold">{Math.round(weatherData.main.temp)}°{unit === 'metric' ? 'C' : 'F'}</p>
                <p className="text-[var(--muted-foreground)] capitalize">{weatherData.weather[0].description}</p>
              </div>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm text-[var(--muted-foreground)]">Feels like {Math.round(weatherData.main.feels_like)}°</p>
              <p className="text-sm">
                <span className="text-blue-500">L: {Math.round(weatherData.main.temp_min)}°</span>
                {' / '}
                <span className="text-red-500">H: {Math.round(weatherData.main.temp_max)}°</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comfort Score & Sun Timer Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Comfort Score Card */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Comfort Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={cn("text-5xl font-bold", getComfortColor(comfortScore.score))}>
                  {comfortScore.score}
                </div>
                <div>
                  <Badge className={cn("mb-1", getComfortBgColor(comfortScore.score))}>
                    {comfortScore.label}
                  </Badge>
                  <p className="text-xs text-[var(--muted-foreground)]">out of 100</p>
                </div>
              </div>
              <div className="space-y-1">
                {comfortScore.factors.map((factor, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <span className={factor.positive ? 'text-green-500' : 'text-orange-500'}>
                      {factor.positive ? '✓' : '!'}
                    </span>
                    <span className="text-[var(--muted-foreground)]">{factor.name}:</span>
                    <span>{factor.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sunrise/Sunset Timer Card */}
        <Card className={cn(sunTimer.isGoldenHour && "ring-2 ring-amber-500")}>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              {sunTimer.type === 'sunrise' ? 'Sunrise' : 'Sunset'} Timer
              {sunTimer.isGoldenHour && (
                <Badge className="bg-amber-500 ml-2">Golden Hour</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold font-mono">{sunTimer.timeLeft}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  until {sunTimer.type} at {sunTimer.targetTime}
                </p>
              </div>
              <div className="text-right">
                <Sun className={cn("h-10 w-10", sunTimer.type === 'sunrise' ? 'text-yellow-500' : 'text-orange-500')} />
                {sunTimer.isGoldenHour && (
                  <p className="text-xs text-amber-500 mt-1">Perfect for photos!</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weather Changelog */}
      {weatherChanges.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Weather Changelog
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {weatherChanges.slice(0, 5).map((change) => (
                <div key={change.id} className="flex items-center gap-3 text-sm p-2 rounded-lg bg-[var(--secondary)]/50">
                  {change.direction === 'up' && <TrendingUp className="h-4 w-4 text-red-500" />}
                  {change.direction === 'down' && <TrendingDown className="h-4 w-4 text-blue-500" />}
                  {change.direction === 'neutral' && <Minus className="h-4 w-4 text-gray-500" />}
                  <span className="flex-1">{change.message}</span>
                  <span className="text-xs text-[var(--muted-foreground)]">{change.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weather Details Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Wind className="h-5 w-5 text-[var(--muted-foreground)]" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Wind</p>
                <p className="font-medium">{weatherData.wind.speed} {unit === 'metric' ? 'm/s' : 'mph'}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{getWindDirection(weatherData.wind.deg)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Droplets className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Humidity</p>
                <p className="font-medium">{weatherData.main.humidity}%</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {weatherData.main.humidity < 30 ? 'Dry' : weatherData.main.humidity > 70 ? 'Humid' : 'Comfortable'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Gauge className="h-5 w-5 text-[var(--muted-foreground)]" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Pressure</p>
                <p className="font-medium">{weatherData.main.pressure} hPa</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {weatherData.main.pressure < 1000 ? 'Low' : weatherData.main.pressure > 1020 ? 'High' : 'Normal'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Eye className="h-5 w-5 text-[var(--muted-foreground)]" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Visibility</p>
                <p className="font-medium">{(weatherData.visibility / 1000).toFixed(1)} km</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {weatherData.visibility > 5000 ? 'Clear' : 'Limited'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Cloud className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Cloud Cover</p>
                <p className="font-medium">{weatherData.clouds.all}%</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {weatherData.clouds.all < 25 ? 'Clear' : weatherData.clouds.all < 75 ? 'Partly Cloudy' : 'Cloudy'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <div className={cn("h-5 w-5 rounded-full", getAqiColor(weatherData.airQuality.aqi))} />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Air Quality</p>
                <p className="font-medium">{getAqiLabel(weatherData.airQuality.aqi)}</p>
                <p className="text-xs text-[var(--muted-foreground)]">AQI: {weatherData.airQuality.aqi}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Sun className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Sunrise</p>
                <p className="font-medium">
                  {new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Sun className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">Sunset</p>
                <p className="font-medium">
                  {new Date(weatherData.sys.sunset * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CurrentWeather;
