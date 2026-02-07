import React, { useState, useEffect } from 'react';
import axios from 'axios';
import GridLayout from 'react-grid-layout';
import { Sun, Cloud, CloudRain, Thermometer, Droplets, Wind, Eye, Gauge, Activity, Clock, MapPin, Settings, RefreshCw, X, Plus, GripVertical } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';
import 'react-grid-layout/css/styles.css';

// Available widget types
const WIDGET_TYPES = {
  temperature: {
    id: 'temperature',
    name: 'Temperature',
    icon: Thermometer,
    minW: 1,
    minH: 1,
    defaultW: 2,
    defaultH: 2,
  },
  humidity: {
    id: 'humidity',
    name: 'Humidity',
    icon: Droplets,
    minW: 1,
    minH: 1,
    defaultW: 1,
    defaultH: 2,
  },
  wind: {
    id: 'wind',
    name: 'Wind',
    icon: Wind,
    minW: 1,
    minH: 1,
    defaultW: 1,
    defaultH: 2,
  },
  pressure: {
    id: 'pressure',
    name: 'Pressure',
    icon: Gauge,
    minW: 1,
    minH: 1,
    defaultW: 1,
    defaultH: 2,
  },
  visibility: {
    id: 'visibility',
    name: 'Visibility',
    icon: Eye,
    minW: 1,
    minH: 1,
    defaultW: 1,
    defaultH: 2,
  },
  comfort: {
    id: 'comfort',
    name: 'Comfort Score',
    icon: Activity,
    minW: 2,
    minH: 2,
    defaultW: 2,
    defaultH: 2,
  },
  sunTimes: {
    id: 'sunTimes',
    name: 'Sun Times',
    icon: Sun,
    minW: 2,
    minH: 1,
    defaultW: 2,
    defaultH: 2,
  },
  conditions: {
    id: 'conditions',
    name: 'Conditions',
    icon: Cloud,
    minW: 2,
    minH: 2,
    defaultW: 2,
    defaultH: 2,
  },
  clock: {
    id: 'clock',
    name: 'Clock',
    icon: Clock,
    minW: 1,
    minH: 1,
    defaultW: 2,
    defaultH: 2,
  },
  location: {
    id: 'location',
    name: 'Location',
    icon: MapPin,
    minW: 2,
    minH: 1,
    defaultW: 2,
    defaultH: 1,
  },
};

// Default layout
const DEFAULT_LAYOUT = [
  { i: 'conditions', x: 0, y: 0, w: 2, h: 2 },
  { i: 'temperature', x: 2, y: 0, w: 2, h: 2 },
  { i: 'comfort', x: 4, y: 0, w: 2, h: 2 },
  { i: 'humidity', x: 0, y: 2, w: 1, h: 2 },
  { i: 'wind', x: 1, y: 2, w: 1, h: 2 },
  { i: 'pressure', x: 2, y: 2, w: 1, h: 2 },
  { i: 'visibility', x: 3, y: 2, w: 1, h: 2 },
  { i: 'sunTimes', x: 4, y: 2, w: 2, h: 2 },
];

const DEFAULT_WIDGETS = ['conditions', 'temperature', 'comfort', 'humidity', 'wind', 'pressure', 'visibility', 'sunTimes'];

// Calculate comfort score
const calculateComfort = (temp, humidity, wind) => {
  let score = 50;
  if (temp >= 18 && temp <= 26) score += 25;
  else if (temp >= 10 && temp <= 32) score += 10;
  else score -= 15;

  if (humidity >= 40 && humidity <= 60) score += 15;
  else if (humidity >= 30 && humidity <= 70) score += 5;
  else score -= 10;

  if (wind < 5) score += 10;
  else if (wind > 15) score -= 10;

  return Math.max(0, Math.min(100, score));
};

const WidgetsDashboard = ({ location, unit, language }) => {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [layout, setLayout] = useState(() => {
    const saved = localStorage.getItem('widgets-layout');
    return saved ? JSON.parse(saved) : DEFAULT_LAYOUT;
  });
  const [activeWidgets, setActiveWidgets] = useState(() => {
    const saved = localStorage.getItem('active-widgets');
    return saved ? JSON.parse(saved) : DEFAULT_WIDGETS;
  });
  const [isEditing, setIsEditing] = useState(false);
  const [containerWidth, setContainerWidth] = useState(1200);

  // Update time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Measure container width
  useEffect(() => {
    const updateWidth = () => {
      const container = document.getElementById('widgets-container');
      if (container) {
        setContainerWidth(container.offsetWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Fetch weather data
  useEffect(() => {
    if (location) fetchWeatherData();
  }, [location, unit]);

  const fetchWeatherData = async () => {
    setLoading(true);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const lat = location?.lat || 40.7128;
      const lon = location?.lon || -74.0060;
      const units = unit === 'metric' ? 'metric' : 'imperial';

      const [weatherResponse, airQualityResponse] = await Promise.all([
        axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`),
        axios.get(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
      ]);

      setWeatherData({
        ...weatherResponse.data,
        aqi: airQualityResponse.data.list[0]?.main?.aqi || 1,
      });
    } catch (err) {
      console.error('Weather error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Save layout changes
  const onLayoutChange = (newLayout) => {
    setLayout(newLayout);
    localStorage.setItem('widgets-layout', JSON.stringify(newLayout));
  };

  // Add widget
  const addWidget = (widgetId) => {
    if (activeWidgets.includes(widgetId)) return;

    const widget = WIDGET_TYPES[widgetId];
    const newLayout = [
      ...layout,
      {
        i: widgetId,
        x: 0,
        y: Infinity, // Put at bottom
        w: widget.defaultW,
        h: widget.defaultH,
        minW: widget.minW,
        minH: widget.minH,
      }
    ];

    setActiveWidgets([...activeWidgets, widgetId]);
    setLayout(newLayout);
    localStorage.setItem('active-widgets', JSON.stringify([...activeWidgets, widgetId]));
    localStorage.setItem('widgets-layout', JSON.stringify(newLayout));
  };

  // Remove widget
  const removeWidget = (widgetId) => {
    const newActiveWidgets = activeWidgets.filter(id => id !== widgetId);
    const newLayout = layout.filter(item => item.i !== widgetId);

    setActiveWidgets(newActiveWidgets);
    setLayout(newLayout);
    localStorage.setItem('active-widgets', JSON.stringify(newActiveWidgets));
    localStorage.setItem('widgets-layout', JSON.stringify(newLayout));
  };

  // Reset to default
  const resetLayout = () => {
    setLayout(DEFAULT_LAYOUT);
    setActiveWidgets(DEFAULT_WIDGETS);
    localStorage.setItem('widgets-layout', JSON.stringify(DEFAULT_LAYOUT));
    localStorage.setItem('active-widgets', JSON.stringify(DEFAULT_WIDGETS));
  };

  // Render individual widget content
  const renderWidgetContent = (widgetId) => {
    if (!weatherData && widgetId !== 'clock') {
      return <RefreshCw className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />;
    }

    const tempC = unit === 'imperial' && weatherData
      ? (weatherData.main.temp - 32) * 5/9
      : weatherData?.main.temp || 0;

    switch (widgetId) {
      case 'temperature':
        return (
          <div className="text-center">
            <Thermometer className="h-8 w-8 mx-auto text-orange-500 mb-2" />
            <p className="text-4xl font-bold">{Math.round(weatherData.main.temp)}°</p>
            <p className="text-sm text-[var(--muted-foreground)]">{unit === 'metric' ? 'Celsius' : 'Fahrenheit'}</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Feels like {Math.round(weatherData.main.feels_like)}°
            </p>
          </div>
        );

      case 'humidity':
        return (
          <div className="text-center">
            <Droplets className="h-8 w-8 mx-auto text-blue-500 mb-2" />
            <p className="text-3xl font-bold">{weatherData.main.humidity}%</p>
            <p className="text-sm text-[var(--muted-foreground)]">Humidity</p>
          </div>
        );

      case 'wind':
        return (
          <div className="text-center">
            <Wind className="h-8 w-8 mx-auto text-gray-500 mb-2" />
            <p className="text-3xl font-bold">{weatherData.wind.speed}</p>
            <p className="text-sm text-[var(--muted-foreground)]">{unit === 'metric' ? 'm/s' : 'mph'}</p>
          </div>
        );

      case 'pressure':
        return (
          <div className="text-center">
            <Gauge className="h-8 w-8 mx-auto text-purple-500 mb-2" />
            <p className="text-3xl font-bold">{weatherData.main.pressure}</p>
            <p className="text-sm text-[var(--muted-foreground)]">hPa</p>
          </div>
        );

      case 'visibility':
        return (
          <div className="text-center">
            <Eye className="h-8 w-8 mx-auto text-cyan-500 mb-2" />
            <p className="text-3xl font-bold">{(weatherData.visibility / 1000).toFixed(1)}</p>
            <p className="text-sm text-[var(--muted-foreground)]">km</p>
          </div>
        );

      case 'comfort':
        const comfort = calculateComfort(tempC, weatherData.main.humidity, weatherData.wind.speed);
        const comfortColor = comfort >= 70 ? 'text-green-500' : comfort >= 40 ? 'text-yellow-500' : 'text-red-500';
        return (
          <div className="text-center">
            <Activity className={cn("h-8 w-8 mx-auto mb-2", comfortColor)} />
            <p className={cn("text-4xl font-bold", comfortColor)}>{comfort}</p>
            <p className="text-sm text-[var(--muted-foreground)]">Comfort Score</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">out of 100</p>
          </div>
        );

      case 'sunTimes':
        return (
          <div className="flex justify-around items-center h-full">
            <div className="text-center">
              <Sun className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
              <p className="text-lg font-bold">
                {new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">Sunrise</p>
            </div>
            <div className="text-center">
              <Sun className="h-8 w-8 mx-auto text-orange-500 mb-2" />
              <p className="text-lg font-bold">
                {new Date(weatherData.sys.sunset * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">Sunset</p>
            </div>
          </div>
        );

      case 'conditions':
        return (
          <div className="text-center">
            <Cloud className="h-12 w-12 mx-auto text-gray-500 mb-2" />
            <p className="text-xl font-bold capitalize">{weatherData.weather[0].main}</p>
            <p className="text-sm text-[var(--muted-foreground)] capitalize">{weatherData.weather[0].description}</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">Clouds: {weatherData.clouds.all}%</p>
          </div>
        );

      case 'clock':
        return (
          <div className="text-center">
            <Clock className="h-8 w-8 mx-auto text-blue-500 mb-2" />
            <p className="text-3xl font-bold font-mono">
              {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p className="text-sm text-[var(--muted-foreground)]">
              {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
        );

      case 'location':
        return (
          <div className="flex items-center justify-center gap-2">
            <MapPin className="h-5 w-5 text-[var(--primary)]" />
            <span className="font-medium">{weatherData.name}, {weatherData.sys.country}</span>
          </div>
        );

      default:
        return <p>Unknown widget</p>;
    }
  };

  if (!location) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <Settings className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4" />
          <p className="text-[var(--muted-foreground)]">Select a location to view dashboard</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-6 w-6" />
                Customizable Dashboard
              </CardTitle>
              <p className="text-sm text-[var(--muted-foreground)]">
                Drag and drop widgets to customize your view
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={isEditing ? 'default' : 'outline'}
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Done Editing' : 'Edit Layout'}
              </Button>
              <Button variant="outline" size="sm" onClick={resetLayout}>
                Reset
              </Button>
              <Button variant="ghost" size="icon" onClick={fetchWeatherData}>
                <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Add Widgets Panel */}
        {isEditing && (
          <CardContent>
            <p className="text-sm font-medium mb-2">Add Widgets:</p>
            <div className="flex flex-wrap gap-2">
              {Object.values(WIDGET_TYPES).map((widget) => {
                const isActive = activeWidgets.includes(widget.id);
                const Icon = widget.icon;
                return (
                  <Button
                    key={widget.id}
                    variant={isActive ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => isActive ? removeWidget(widget.id) : addWidget(widget.id)}
                    className="flex items-center gap-1"
                  >
                    <Icon className="h-4 w-4" />
                    {widget.name}
                    {isActive ? <X className="h-3 w-3 ml-1" /> : <Plus className="h-3 w-3 ml-1" />}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Widgets Grid */}
      <div id="widgets-container" className="min-h-[400px]">
        {loading && !weatherData ? (
          <Card className="text-center py-12">
            <CardContent>
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-[var(--muted-foreground)]" />
              <p className="mt-4 text-[var(--muted-foreground)]">Loading dashboard...</p>
            </CardContent>
          </Card>
        ) : (
          <GridLayout
            className="layout"
            layout={layout.filter(item => activeWidgets.includes(item.i))}
            cols={6}
            rowHeight={80}
            width={containerWidth}
            onLayoutChange={onLayoutChange}
            isDraggable={isEditing}
            isResizable={isEditing}
            draggableHandle=".drag-handle"
            margin={[16, 16]}
          >
            {activeWidgets.map((widgetId) => {
              const widget = WIDGET_TYPES[widgetId];
              if (!widget) return null;

              return (
                <div key={widgetId} className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
                  <div className="h-full flex flex-col">
                    {isEditing && (
                      <div className="drag-handle flex items-center justify-between px-3 py-2 bg-[var(--secondary)]/50 cursor-move">
                        <div className="flex items-center gap-2">
                          <GripVertical className="h-4 w-4 text-[var(--muted-foreground)]" />
                          <span className="text-xs font-medium">{widget.name}</span>
                        </div>
                        <button
                          onClick={() => removeWidget(widgetId)}
                          className="text-[var(--muted-foreground)] hover:text-red-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    <div className={cn(
                      "flex-1 flex items-center justify-center p-4",
                      isEditing && "pt-2"
                    )}>
                      {renderWidgetContent(widgetId)}
                    </div>
                  </div>
                </div>
              );
            })}
          </GridLayout>
        )}
      </div>

      {/* Instructions */}
      {isEditing && (
        <Card className="bg-[var(--secondary)]/30">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3 text-sm text-[var(--muted-foreground)]">
              <Settings className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[var(--foreground)]">Editing Mode</p>
                <p>Drag widgets by their header to reposition. Resize from corners. Click the X to remove. Your layout is saved automatically.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WidgetsDashboard;
