import React, { useState } from 'react';
import { Settings as SettingsIcon, Sun, Moon, Globe, Thermometer, Bell, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';

const Settings = ({ theme, toggleTheme, unit, setUnit, language, setLanguage }) => {
  const [notifications, setNotifications] = useState({
    weatherAlerts: true,
    dailyForecast: false,
    severeWeather: true,
  });

  const themes = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
  ];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'ja', name: '日本語' },
    { code: 'zh', name: '中文' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <SettingsIcon className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Customize your weather experience</p>
        </div>
      </div>

      {/* Theme Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Appearance</CardTitle>
          <CardDescription>Choose your preferred theme</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            {themes.map((t) => (
              <Button
                key={t.id}
                variant={theme === t.id ? "default" : "outline"}
                className="flex-1"
                onClick={() => {
                  if (theme !== t.id) toggleTheme();
                }}
              >
                <t.icon className="h-4 w-4 mr-2" />
                {t.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Temperature Units */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Thermometer className="h-5 w-5 mr-2" />
            Temperature Unit
          </CardTitle>
          <CardDescription>Select your preferred temperature unit</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Button
              variant={unit === 'metric' ? "default" : "outline"}
              className="flex-1"
              onClick={() => setUnit('metric')}
            >
              Celsius (°C)
            </Button>
            <Button
              variant={unit === 'imperial' ? "default" : "outline"}
              className="flex-1"
              onClick={() => setUnit('imperial')}
            >
              Fahrenheit (°F)
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Language Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Globe className="h-5 w-5 mr-2" />
            Language
          </CardTitle>
          <CardDescription>Choose your preferred language</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {languages.map((lang) => (
              <Button
                key={lang.code}
                variant={language === lang.code ? "default" : "outline"}
                size="sm"
                onClick={() => setLanguage(lang.code)}
                className="justify-start"
              >
                {language === lang.code && <Check className="h-4 w-4 mr-2" />}
                {lang.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Bell className="h-5 w-5 mr-2" />
            Notifications
          </CardTitle>
          <CardDescription>Manage your notification preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: 'weatherAlerts', label: 'Weather Alerts', desc: 'Get notified about weather changes' },
            { key: 'dailyForecast', label: 'Daily Forecast', desc: 'Receive daily weather summary' },
            { key: 'severeWeather', label: 'Severe Weather', desc: 'Critical weather warnings' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
              <Button
                variant={notifications[item.key] ? "default" : "outline"}
                size="sm"
                onClick={() => setNotifications(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
              >
                {notifications[item.key] ? 'On' : 'Off'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
