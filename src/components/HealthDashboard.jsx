import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Brain, Heart, Wind, Droplets, Thermometer, AlertTriangle, CheckCircle, Info, RefreshCw, Gauge } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

// Health risk calculation utilities
const calculateMigraineRisk = (pressure, pressureChange) => {
  // Pressure below 1000 hPa or rapid changes increase migraine risk
  let risk = 0;

  if (pressure < 1000) risk += 30;
  else if (pressure < 1010) risk += 15;

  if (Math.abs(pressureChange) > 10) risk += 40;
  else if (Math.abs(pressureChange) > 5) risk += 20;

  // Cap at 100
  return Math.min(risk, 100);
};

const calculateAsthmaRisk = (humidity, aqi, temp, windSpeed) => {
  let risk = 0;

  // High humidity
  if (humidity > 70) risk += 25;
  else if (humidity < 30) risk += 15;

  // Poor air quality
  if (aqi >= 4) risk += 35;
  else if (aqi >= 3) risk += 20;
  else if (aqi >= 2) risk += 10;

  // Extreme temperatures
  if (temp < 5 || temp > 35) risk += 20;

  // High wind (can carry allergens)
  if (windSpeed > 10) risk += 10;

  return Math.min(risk, 100);
};

const calculateJointPainRisk = (pressure, humidity, temp) => {
  let risk = 0;

  // Low pressure
  if (pressure < 1000) risk += 35;
  else if (pressure < 1010) risk += 20;

  // High humidity
  if (humidity > 70) risk += 25;

  // Cold temperatures
  if (temp < 10) risk += 25;
  else if (temp < 15) risk += 15;

  return Math.min(risk, 100);
};

const calculateAllergyRisk = (humidity, windSpeed, temp, weatherCondition) => {
  let risk = 0;

  // Dry, windy conditions spread pollen
  if (humidity < 50 && windSpeed > 5) risk += 30;

  // Warm temperatures increase pollen
  if (temp > 15 && temp < 30) risk += 25;

  // Rain washes away pollen
  if (weatherCondition?.includes('Rain')) risk -= 20;

  // Clear, sunny days are worst
  if (weatherCondition === 'Clear') risk += 20;

  return Math.max(0, Math.min(risk, 100));
};

const calculateMoodRisk = (clouds, humidity, pressure, daylight) => {
  let positiveScore = 50; // Start neutral

  // Sunny = better mood
  if (clouds < 25) positiveScore += 25;
  else if (clouds > 75) positiveScore -= 20;

  // Comfortable humidity
  if (humidity >= 40 && humidity <= 60) positiveScore += 10;
  else if (humidity > 80) positiveScore -= 15;

  // Stable pressure
  if (pressure >= 1010 && pressure <= 1025) positiveScore += 10;

  return Math.max(0, Math.min(positiveScore, 100));
};

const getRiskLevel = (risk) => {
  if (risk >= 70) return { label: 'High', color: 'text-red-500', bg: 'bg-red-500' };
  if (risk >= 40) return { label: 'Moderate', color: 'text-orange-500', bg: 'bg-orange-500' };
  if (risk >= 20) return { label: 'Low', color: 'text-yellow-500', bg: 'bg-yellow-500' };
  return { label: 'Very Low', color: 'text-green-500', bg: 'bg-green-500' };
};

const getPositiveLevel = (score) => {
  if (score >= 70) return { label: 'Excellent', color: 'text-green-500', bg: 'bg-green-500' };
  if (score >= 50) return { label: 'Good', color: 'text-emerald-500', bg: 'bg-emerald-500' };
  if (score >= 30) return { label: 'Fair', color: 'text-yellow-500', bg: 'bg-yellow-500' };
  return { label: 'Low', color: 'text-orange-500', bg: 'bg-orange-500' };
};

const HealthDashboard = ({ location, unit, language }) => {
  const [weatherData, setWeatherData] = useState(null);
  const [healthMetrics, setHealthMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [previousPressure, setPreviousPressure] = useState(null);

  useEffect(() => {
    if (location) fetchWeatherData();
  }, [location, unit]);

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

      const weather = weatherResponse.data;
      const aqi = airQualityResponse.data.list[0]?.main?.aqi || 1;

      // Convert temp to Celsius for calculations
      const tempC = unit === 'imperial' ? (weather.main.temp - 32) * 5/9 : weather.main.temp;
      const windSpeedMs = unit === 'imperial' ? weather.wind.speed * 0.447 : weather.wind.speed;

      // Calculate pressure change
      const pressureChange = previousPressure ? weather.main.pressure - previousPressure : 0;
      setPreviousPressure(weather.main.pressure);

      // Calculate all health metrics
      const metrics = {
        migraine: {
          risk: calculateMigraineRisk(weather.main.pressure, pressureChange),
          icon: Brain,
          title: 'Migraine Risk',
          description: 'Based on barometric pressure changes',
          tips: weather.main.pressure < 1010
            ? ['Stay hydrated', 'Avoid bright lights', 'Rest in a quiet room']
            : ['Low risk today', 'Maintain regular sleep schedule'],
        },
        asthma: {
          risk: calculateAsthmaRisk(weather.main.humidity, aqi, tempC, windSpeedMs),
          icon: Wind,
          title: 'Asthma/Respiratory',
          description: 'Based on air quality and humidity',
          tips: aqi >= 3
            ? ['Limit outdoor activities', 'Keep inhaler nearby', 'Use air purifier indoors']
            : ['Good day for outdoor activities', 'Air quality is acceptable'],
        },
        jointPain: {
          risk: calculateJointPainRisk(weather.main.pressure, weather.main.humidity, tempC),
          icon: Activity,
          title: 'Joint Pain Index',
          description: 'For arthritis and joint conditions',
          tips: weather.main.pressure < 1010
            ? ['Gentle stretching recommended', 'Stay warm', 'Consider warm compress']
            : ['Good conditions for activity', 'Stay active'],
        },
        allergy: {
          risk: calculateAllergyRisk(weather.main.humidity, windSpeedMs, tempC, weather.weather[0]?.main),
          icon: Droplets,
          title: 'Allergy Severity',
          description: 'Pollen and allergen forecast',
          tips: weather.weather[0]?.main === 'Rain'
            ? ['Rain washes away pollen', 'Good time to go outside']
            : ['Keep windows closed', 'Shower after outdoor activities', 'Check pollen counts'],
        },
        mood: {
          score: calculateMoodRisk(weather.clouds.all, weather.main.humidity, weather.main.pressure),
          icon: Heart,
          title: 'Mood & Energy',
          description: 'Weather impact on wellbeing',
          tips: weather.clouds.all < 50
            ? ['Great day for outdoor activities', 'Natural light boosts mood']
            : ['Try light therapy', 'Stay socially connected', 'Exercise indoors'],
        },
      };

      setWeatherData({
        ...weather,
        aqi,
        pressureChange,
      });
      setHealthMetrics(metrics);

    } catch (err) {
      console.error('Health data error:', err);
      setError('Failed to fetch health data');
    } finally {
      setLoading(false);
    }
  };

  if (!location) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <Activity className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4" />
          <p className="text-[var(--muted-foreground)]">Select a location to view health predictions</p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-[var(--muted-foreground)]" />
          <p className="mt-4 text-[var(--muted-foreground)]">Analyzing health conditions...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <AlertTriangle className="h-12 w-12 mx-auto text-orange-500 mb-4" />
          <p className="text-[var(--muted-foreground)]">{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-red-500" />
            Predictive Health Dashboard
          </CardTitle>
          <p className="text-sm text-[var(--muted-foreground)]">
            Weather-based health predictions for {location.name}
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span>Pressure: {weatherData?.main.pressure} hPa</span>
            </div>
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-blue-500" />
              <span>Humidity: {weatherData?.main.humidity}%</span>
            </div>
            <div className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-orange-500" />
              <span>Temp: {Math.round(weatherData?.main.temp)}°{unit === 'metric' ? 'C' : 'F'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={cn(
                "h-4 w-4 rounded-full",
                weatherData?.aqi <= 2 ? "bg-green-500" : weatherData?.aqi <= 3 ? "bg-yellow-500" : "bg-red-500"
              )} />
              <span>AQI: {['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'][weatherData?.aqi - 1]}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Health Metrics Grid */}
      {healthMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Migraine Risk */}
          <HealthCard metric={healthMetrics.migraine} isRisk={true} />

          {/* Asthma Risk */}
          <HealthCard metric={healthMetrics.asthma} isRisk={true} />

          {/* Joint Pain */}
          <HealthCard metric={healthMetrics.jointPain} isRisk={true} />

          {/* Allergy */}
          <HealthCard metric={healthMetrics.allergy} isRisk={true} />

          {/* Mood */}
          <HealthCard metric={healthMetrics.mood} isRisk={false} />
        </div>
      )}

      {/* Overall Summary */}
      {healthMetrics && (
        <Card className="bg-gradient-to-r from-blue-500/10 to-green-500/10">
          <CardHeader>
            <CardTitle className="text-lg">Today's Health Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(healthMetrics).map(([key, metric]) => {
                const level = key === 'mood'
                  ? getPositiveLevel(metric.score)
                  : getRiskLevel(metric.risk);
                const value = key === 'mood' ? metric.score : metric.risk;

                return (
                  <div key={key} className="flex items-center gap-3">
                    <metric.icon className={cn("h-5 w-5", level.color)} />
                    <span className="flex-1">{metric.title}</span>
                    <div className="w-32 bg-[var(--secondary)] rounded-full h-2">
                      <div
                        className={cn("h-2 rounded-full transition-all", level.bg)}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                    <Badge className={cn("w-20 justify-center", level.bg)}>
                      {level.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Disclaimer */}
      <Card className="bg-[var(--secondary)]/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
            <div className="text-sm text-[var(--muted-foreground)]">
              <p className="font-medium text-[var(--foreground)]">Disclaimer</p>
              <p>
                These predictions are based on general weather-health correlations and are for informational purposes only.
                They are not medical advice. Always consult healthcare professionals for medical concerns.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Individual Health Card Component
const HealthCard = ({ metric, isRisk }) => {
  const value = isRisk ? metric.risk : metric.score;
  const level = isRisk ? getRiskLevel(value) : getPositiveLevel(value);
  const Icon = metric.icon;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Icon className={cn("h-5 w-5", level.color)} />
            {metric.title}
          </CardTitle>
          <Badge className={cn(level.bg)}>{level.label}</Badge>
        </div>
        <p className="text-xs text-[var(--muted-foreground)]">{metric.description}</p>
      </CardHeader>
      <CardContent>
        {/* Progress Ring */}
        <div className="flex items-center gap-4 mb-4">
          <div className="relative h-16 w-16">
            <svg className="h-16 w-16 transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="6"
                fill="none"
                className="text-[var(--secondary)]"
              />
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="6"
                fill="none"
                strokeDasharray={`${value * 1.76} 176`}
                className={level.color}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={cn("text-lg font-bold", level.color)}>{value}</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{isRisk ? 'Risk Level' : 'Score'}</p>
            <p className="text-2xl font-bold">{value}%</p>
          </div>
        </div>

        {/* Tips */}
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--muted-foreground)]">Recommendations:</p>
          {metric.tips.slice(0, 2).map((tip, idx) => (
            <div key={idx} className="flex items-center gap-2 text-xs">
              <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
              <span>{tip}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default HealthDashboard;
