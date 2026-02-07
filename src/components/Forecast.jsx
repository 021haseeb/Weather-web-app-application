import React, { useState, useEffect } from 'react';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, RadialLinearScale } from 'chart.js';
import { FaTemperatureHigh, FaTint, FaWind, FaCloudRain, FaEye, FaCompress, FaSun, FaSmog, FaBolt, FaSnowflake, FaCloud, FaUmbrella, FaDownload, FaExpand, FaCompressArrowsAlt, FaChartLine, FaChartBar, FaChartPie, FaTachometerAlt } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './Forecast.module.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, RadialLinearScale);

const Forecast = ({ location, unit, language }) => {
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState('hourly'); // 'hourly', 'daily', 'advanced'
  const [chartType, setChartType] = useState('line'); // 'line', 'bar', 'radar', 'doughnut'
  const [expandedView, setExpandedView] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState('temperature'); // 'temperature', 'humidity', 'wind', 'precipitation'
  const [timeRange, setTimeRange] = useState('24h'); // '24h', '5d'

  useEffect(() => {
    if (location) {
      fetchForecastData();
    }
  }, [location, unit]);

  const fetchForecastData = async () => {
    setLoading(true);
    setError(null);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const lat = location?.lat || 40.7128;
      const lon = location?.lon || -74.0060;
      const units = unit === 'metric' ? 'metric' : 'imperial';

      // Fetch 5-day/3-hour forecast from OpenWeatherMap (free tier)
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`
      );
      const data = await response.json();

      if (data.cod !== '200') {
        throw new Error(data.message || 'Failed to fetch forecast');
      }

      // Process hourly data (3-hour intervals from API)
      const hourlyData = data.list.map((item) => ({
        time: new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        fullDate: new Date(item.dt * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit' }),
        temp: Math.round(item.main.temp),
        humidity: item.main.humidity,
        windSpeed: Math.round(item.wind.speed),
        windDirection: item.wind.deg,
        precipitation: Math.round((item.pop || 0) * 100), // Probability of precipitation
        pressure: item.main.pressure,
        visibility: item.visibility ? (item.visibility / 1000).toFixed(1) : 10,
        feelsLike: Math.round(item.main.feels_like),
        cloudCover: item.clouds.all,
        icon: item.weather[0].icon,
        weatherCondition: item.weather[0].main,
        description: item.weather[0].description
      }));

      // Aggregate to daily data
      const dailyMap = {};
      data.list.forEach((item) => {
        const date = new Date(item.dt * 1000).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        if (!dailyMap[date]) {
          dailyMap[date] = {
            date,
            temps: [],
            humidity: [],
            windSpeed: [],
            precipitation: [],
            pressure: [],
            conditions: []
          };
        }
        dailyMap[date].temps.push(item.main.temp);
        dailyMap[date].humidity.push(item.main.humidity);
        dailyMap[date].windSpeed.push(item.wind.speed);
        dailyMap[date].precipitation.push((item.pop || 0) * 100);
        dailyMap[date].pressure.push(item.main.pressure);
        dailyMap[date].conditions.push(item.weather[0].main);
      });

      const dailyData = Object.values(dailyMap).map((day) => ({
        date: day.date,
        temp_max: Math.round(Math.max(...day.temps)),
        temp_min: Math.round(Math.min(...day.temps)),
        humidity: Math.round(day.humidity.reduce((a, b) => a + b, 0) / day.humidity.length),
        windSpeed: Math.round(day.windSpeed.reduce((a, b) => a + b, 0) / day.windSpeed.length),
        precipitation: Math.round(Math.max(...day.precipitation)),
        pressure: Math.round(day.pressure.reduce((a, b) => a + b, 0) / day.pressure.length),
        weatherCondition: day.conditions.sort((a, b) =>
          day.conditions.filter(v => v === a).length - day.conditions.filter(v => v === b).length
        ).pop() // Most common condition
      }));

      setForecastData({ hourly: hourlyData, daily: dailyData });
    } catch (err) {
      console.error('Forecast API Error:', err);
      setError('Failed to fetch forecast data. Please check your API key and try again.');
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (iconCode) => {
    const iconMap = {
      // Day icons
      '01d': '☀️',
      '02d': '⛅',
      '03d': '☁️',
      '04d': '☁️',
      '09d': '🌧️',
      '10d': '🌦️',
      '11d': '⛈️',
      '13d': '❄️',
      '50d': '🌫️',
      // Night icons
      '01n': '🌙',
      '02n': '☁️',
      '03n': '☁️',
      '04n': '☁️',
      '09n': '🌧️',
      '10n': '🌧️',
      '11n': '⛈️',
      '13n': '❄️',
      '50n': '🌫️'
    };
    return iconMap[iconCode] || '🌤️';
  };

  const getAdvancedChartData = () => {
    const data = view === 'hourly' ? forecastData?.hourly : forecastData?.daily;
    if (!data) return null;

    switch (selectedMetric) {
      case 'temperature':
        return {
          labels: data.map(item => view === 'hourly' ? item.time : item.date),
          datasets: [
            {
              label: `Temperature (°${unit === 'metric' ? 'C' : 'F'})`,
              data: data.map(item => view === 'hourly' ? item.temp : item.temp_max),
              borderColor: '#ff6b6b',
              backgroundColor: 'rgba(255, 107, 107, 0.1)',
              tension: 0.4,
              fill: true,
            },
            ...(view === 'daily' ? [{
              label: `Min Temperature (°${unit === 'metric' ? 'C' : 'F'})`,
              data: data.map(item => item.temp_min),
              borderColor: '#4ecdc4',
              backgroundColor: 'rgba(78, 205, 196, 0.1)',
              tension: 0.4,
              fill: true,
            }] : []),
            ...(view === 'hourly' ? [{
              label: `Feels Like (°${unit === 'metric' ? 'C' : 'F'})`,
              data: data.map(item => item.feelsLike),
              borderColor: '#45b7d1',
              backgroundColor: 'rgba(69, 183, 209, 0.1)',
              tension: 0.4,
              fill: false,
            }] : [])
          ]
        };
      case 'humidity':
        return {
          labels: data.map(item => view === 'hourly' ? item.time : item.date),
          datasets: [{
            label: 'Humidity (%)',
            data: data.map(item => item.humidity),
            borderColor: '#6c5ce7',
            backgroundColor: 'rgba(108, 92, 231, 0.1)',
            tension: 0.4,
            fill: true,
          }]
        };
      case 'wind':
        return {
          labels: data.map(item => view === 'hourly' ? item.time : item.date),
          datasets: [{
            label: `Wind Speed (${unit === 'metric' ? 'm/s' : 'mph'})`,
            data: data.map(item => item.windSpeed),
            borderColor: '#a29bfe',
            backgroundColor: 'rgba(162, 155, 254, 0.1)',
            tension: 0.4,
            fill: true,
          }]
        };
      case 'precipitation':
        return {
          labels: data.map(item => view === 'hourly' ? item.time : item.date),
          datasets: [{
            label: 'Precipitation (%)',
            data: data.map(item => item.precipitation),
            borderColor: '#74b9ff',
            backgroundColor: 'rgba(116, 185, 255, 0.6)',
            borderWidth: 1,
          }]
        };
      default:
        return temperatureChartData;
    }
  };

  const getDoughnutData = () => {
    const data = forecastData?.daily;
    if (!data) return null;

    const weatherTypes = {};
    data.forEach(item => {
      weatherTypes[item.weatherCondition] = (weatherTypes[item.weatherCondition] || 0) + 1;
    });

    return {
      labels: Object.keys(weatherTypes),
      datasets: [{
        data: Object.values(weatherTypes),
        backgroundColor: [
          '#ff6b6b', '#4ecdc4', '#45b7d1', '#6c5ce7', '#a29bfe',
          '#74b9ff', '#fd79a8', '#fdcb6e', '#e17055', '#00b894'
        ],
        borderWidth: 2,
        borderColor: '#fff',
      }]
    };
  };

  const getRadarData = () => {
    const data = forecastData?.daily?.[0];
    if (!data) return null;

    // Normalize values to 0-100 scale for radar chart
    const normalizeTemp = (temp) => Math.min(100, Math.max(0, ((temp + 20) / 60) * 100)); // -20 to 40 range
    const normalizeWind = (wind) => Math.min(100, (wind / 30) * 100); // 0-30 m/s range

    return {
      labels: ['Max Temp', 'Humidity', 'Wind Speed', 'Precipitation', 'Pressure'],
      datasets: [{
        label: 'Weather Conditions',
        data: [
          normalizeTemp(data.temp_max),
          data.humidity,
          normalizeWind(data.windSpeed),
          data.precipitation,
          Math.min(100, ((data.pressure - 980) / 60) * 100) // 980-1040 hPa range
        ],
        borderColor: '#ff6b6b',
        backgroundColor: 'rgba(255, 107, 107, 0.2)',
        pointBackgroundColor: '#ff6b6b',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#ff6b6b',
      }]
    };
  };

  const renderChart = () => {
    const data = getAdvancedChartData();
    if (!data) return null;

    const options = {
      responsive: true,
      plugins: {
        legend: { position: 'top' },
        title: { display: true, text: `${selectedMetric.charAt(0).toUpperCase() + selectedMetric.slice(1)} Analysis` },
      },
      scales: chartType !== 'doughnut' && chartType !== 'radar' ? {
        y: { beginAtZero: true }
      } : undefined,
    };

    switch (chartType) {
      case 'line':
        return <Line data={data} options={options} />;
      case 'bar':
        return <Bar data={data} options={options} />;
      case 'radar':
        return <Radar data={getRadarData()} options={{ ...options, scales: undefined }} />;
      case 'doughnut':
        return <Doughnut data={getDoughnutData()} options={{ ...options, scales: undefined }} />;
      default:
        return <Line data={data} options={options} />;
    }
  };

  const temperatureChartData = {
    labels: view === 'hourly' ? forecastData?.hourly.map(item => item.time) : forecastData?.daily.map(item => item.date),
    datasets: [
      {
        label: `Temperature (°${unit === 'metric' ? 'C' : 'F'})`,
        data: view === 'hourly' ? forecastData?.hourly.map(item => item.temp) : forecastData?.daily.map(item => item.temp_max),
        borderColor: '#007bff',
        backgroundColor: 'rgba(0, 123, 255, 0.1)',
        tension: 0.4,
        fill: true,
      },
      ...(view === 'daily' ? [{
        label: `Min Temperature (°${unit === 'metric' ? 'C' : 'F'})`,
        data: forecastData?.daily.map(item => item.temp_min),
        borderColor: '#6c757d',
        backgroundColor: 'rgba(108, 117, 125, 0.1)',
        tension: 0.4,
        fill: true,
      }] : [])
    ],
  };

  const precipitationChartData = {
    labels: view === 'hourly' ? forecastData?.hourly.map(item => item.time) : forecastData?.daily.map(item => item.date),
    datasets: [
      {
        label: 'Precipitation (%)',
        data: view === 'hourly' ? forecastData?.hourly.map(item => item.precipitation) : forecastData?.daily.map(item => item.precipitation),
        backgroundColor: 'rgba(0, 123, 255, 0.6)',
        borderColor: '#007bff',
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: view === 'hourly' ? '24-Hour Forecast' : '7-Day Forecast',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading forecast data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
        <button onClick={fetchForecastData} className={styles.retryButton}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className={styles.container}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className={styles.header}>
        <h2>Advanced Weather Forecast</h2>
        <div className={styles.controls}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.toggleButton} ${view === 'hourly' ? styles.active : ''}`}
              onClick={() => setView('hourly')}
            >
              Hourly
            </button>
            <button
              className={`${styles.toggleButton} ${view === 'daily' ? styles.active : ''}`}
              onClick={() => setView('daily')}
            >
              Daily
            </button>
            <button
              className={`${styles.toggleButton} ${view === 'advanced' ? styles.active : ''}`}
              onClick={() => setView('advanced')}
            >
              Advanced
            </button>
          </div>
          <div className={styles.timeRangeSelector}>
            <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
              <option value="24h">24 Hours</option>
              <option value="5d">5 Days</option>
            </select>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {view === 'advanced' ? (
          <motion.div
            key="advanced"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className={styles.advancedControls}>
              <div className={styles.metricSelector}>
                <label>Metric:</label>
                <select value={selectedMetric} onChange={(e) => setSelectedMetric(e.target.value)}>
                  <option value="temperature">Temperature</option>
                  <option value="humidity">Humidity</option>
                  <option value="wind">Wind</option>
                  <option value="precipitation">Precipitation</option>
                </select>
              </div>
              <div className={styles.chartTypeSelector}>
                <label>Chart Type:</label>
                <div className={styles.chartButtons}>
                  <button
                    className={`${styles.chartButton} ${chartType === 'line' ? styles.active : ''}`}
                    onClick={() => setChartType('line')}
                  >
                    <FaChartLine />
                  </button>
                  <button
                    className={`${styles.chartButton} ${chartType === 'bar' ? styles.active : ''}`}
                    onClick={() => setChartType('bar')}
                  >
                    <FaChartBar />
                  </button>
                  <button
                    className={`${styles.chartButton} ${chartType === 'radar' ? styles.active : ''}`}
                    onClick={() => setChartType('radar')}
                  >
                    <FaChartPie />
                  </button>
                  <button
                    className={`${styles.chartButton} ${chartType === 'doughnut' ? styles.active : ''}`}
                    onClick={() => setChartType('doughnut')}
                  >
                    <FaChartPie />
                  </button>
                </div>
              </div>
              <button
                className={styles.expandButton}
                onClick={() => setExpandedView(!expandedView)}
              >
                {expandedView ? <FaCompress /> : <FaExpand />} {expandedView ? 'Collapse' : 'Expand'}
              </button>
            </div>

            <div className={`${styles.charts} ${expandedView ? styles.expanded : ''}`}>
              <div className={styles.chartContainer}>
                {renderChart()}
              </div>
              {chartType === 'radar' && (
                <div className={styles.chartContainer}>
                  <h3>Weather Conditions Overview</h3>
                  <Radar data={getRadarData()} />
                </div>
              )}
              {chartType === 'doughnut' && (
                <div className={styles.chartContainer}>
                  <h3>Weather Type Distribution</h3>
                  <Doughnut data={getDoughnutData()} />
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="standard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className={styles.charts}>
              <div className={styles.chartContainer}>
                <h3>Temperature Trend</h3>
                <Line data={temperatureChartData} options={chartOptions} />
              </div>
              <div className={styles.chartContainer}>
                <h3>Precipitation Chance</h3>
                <Bar data={precipitationChartData} options={chartOptions} />
              </div>
            </div>

            <div className={styles.forecastList}>
              {view === 'hourly' ? (
                forecastData?.hourly.map((item, index) => (
                  <motion.div
                    key={index}
                    className={styles.forecastItem}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <div className={styles.time}>{item.time}</div>
                    <div className={styles.icon}>{getWeatherIcon(item.icon)}</div>
                    <div className={styles.tempDetails}>
                      <div className={styles.temp}>{item.temp}°</div>
                      <div className={styles.feelsLike}>Feels like {item.feelsLike}°</div>
                    </div>
                    <div className={styles.details}>
                      <div className={styles.detail}>
                        <FaTint />
                        <span>{item.humidity}%</span>
                      </div>
                      <div className={styles.detail}>
                        <FaWind />
                        <span>{item.windSpeed} {unit === 'metric' ? 'm/s' : 'mph'}</span>
                      </div>
                      <div className={styles.detail}>
                        <FaCloudRain />
                        <span>{item.precipitation}%</span>
                      </div>
                      <div className={styles.detail}>
                        <FaEye />
                        <span>{item.visibility} km</span>
                      </div>
                      <div className={styles.detail}>
                        <FaCloud />
                        <span>{item.cloudCover}%</span>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                forecastData?.daily.map((item, index) => (
                  <motion.div
                    key={index}
                    className={styles.forecastItem}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <div className={styles.date}>{item.date}</div>
                    <div className={styles.weatherInfo}>
                      <div className={styles.description}>{item.weatherCondition}</div>
                    </div>
                    <div className={styles.tempRange}>
                      <span className={styles.tempMax}>{item.temp_max}°</span>
                      <span className={styles.tempMin}>{item.temp_min}°</span>
                    </div>
                    <div className={styles.details}>
                      <div className={styles.detail}>
                        <FaTint />
                        <span>{item.humidity}%</span>
                      </div>
                      <div className={styles.detail}>
                        <FaWind />
                        <span>{item.windSpeed} {unit === 'metric' ? 'm/s' : 'mph'}</span>
                      </div>
                      <div className={styles.detail}>
                        <FaCloudRain />
                        <span>{item.precipitation}%</span>
                      </div>
                      <div className={styles.detail}>
                        <FaTachometerAlt />
                        <span>{item.pressure} hPa</span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Forecast;
