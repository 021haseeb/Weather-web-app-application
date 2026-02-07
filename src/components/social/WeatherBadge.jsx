import React from 'react';
import { Thermometer, Droplets, Wind } from 'lucide-react';
import { cn } from '../../lib/utils';

const WeatherBadge = ({ weather, unit = 'metric', className }) => {
  if (!weather) return null;

  const getWeatherIcon = (iconCode) => {
    if (!iconCode) return null;
    return `https://openweathermap.org/img/wn/${iconCode}.png`;
  };

  const formatTemp = (temp) => {
    if (temp === undefined || temp === null) return '--';
    const value = Math.round(temp);
    return unit === 'metric' ? `${value}°C` : `${value}°F`;
  };

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1.5 rounded-full',
        'bg-[var(--secondary)] text-sm',
        className
      )}
    >
      {weather.icon && (
        <img
          src={getWeatherIcon(weather.icon)}
          alt={weather.condition || 'Weather'}
          className="w-6 h-6"
        />
      )}

      <span className="font-medium">{formatTemp(weather.temp)}</span>

      {weather.condition && (
        <span className="text-[var(--muted-foreground)] hidden sm:inline">
          {weather.condition}
        </span>
      )}

      {weather.humidity !== undefined && (
        <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
          <Droplets className="h-3 w-3" />
          {weather.humidity}%
        </span>
      )}
    </div>
  );
};

const WeatherBadgeCompact = ({ weather, unit = 'metric', className }) => {
  if (!weather) return null;

  const getWeatherIcon = (iconCode) => {
    if (!iconCode) return null;
    return `https://openweathermap.org/img/wn/${iconCode}.png`;
  };

  const formatTemp = (temp) => {
    if (temp === undefined || temp === null) return '--';
    const value = Math.round(temp);
    return unit === 'metric' ? `${value}°` : `${value}°`;
  };

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      {weather.icon && (
        <img
          src={getWeatherIcon(weather.icon)}
          alt={weather.condition || 'Weather'}
          className="w-5 h-5"
        />
      )}
      <span className="text-sm font-medium">{formatTemp(weather.temp)}</span>
    </div>
  );
};

export { WeatherBadge, WeatherBadgeCompact };
