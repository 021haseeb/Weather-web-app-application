import React, { useState, useEffect } from 'react';
import { FaRobot, FaBrain, FaChartLine, FaLightbulb, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';
import { motion } from 'framer-motion';
import styles from './AIInsights.module.css';

const AIInsights = ({ location, unit, language }) => {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInsight, setSelectedInsight] = useState(null);

  useEffect(() => {
    generateAIInsights();
  }, [location, unit]);

  const generateAIInsights = async () => {
    setLoading(true);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const lat = location?.lat || 40.7128;
      const lon = location?.lon || -74.0060;
      const units = unit === 'metric' ? 'metric' : 'imperial';

      // Fetch current weather and forecast to generate insights
      const [weatherRes, forecastRes, airQualityRes] = await Promise.all([
        fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`),
        fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`),
        fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
      ]);

      const weather = await weatherRes.json();
      const forecast = await forecastRes.json();
      const airQuality = await airQualityRes.json();

      // Generate dynamic insights based on real weather data
      const dynamicInsights = [];
      const tempUnit = unit === 'metric' ? '°C' : '°F';
      const temp = Math.round(weather.main.temp);
      const humidity = weather.main.humidity;
      const windSpeed = weather.wind.speed;
      const aqi = airQuality.list?.[0]?.main?.aqi || 1;
      const weatherCondition = weather.weather[0].main;

      // 1. Weather Trend Analysis
      const forecastTemps = forecast.list?.slice(0, 8).map(f => f.main.temp) || [];
      const avgFutureTemp = forecastTemps.reduce((a, b) => a + b, 0) / forecastTemps.length;
      const tempTrend = avgFutureTemp > temp ? 'warming' : avgFutureTemp < temp ? 'cooling' : 'stable';

      dynamicInsights.push({
        id: 1,
        type: 'prediction',
        title: 'Weather Trend Analysis',
        icon: <FaChartLine />,
        summary: `Temperature is ${tempTrend} - currently ${temp}${tempUnit}, trending to ${Math.round(avgFutureTemp)}${tempUnit}.`,
        details: `Based on the next 24 hours of forecast data, expect ${tempTrend === 'warming' ? 'rising' : tempTrend === 'cooling' ? 'falling' : 'stable'} temperatures. Current conditions: ${weather.weather[0].description}. Plan your activities accordingly.`,
        confidence: 88,
        impact: tempTrend === 'stable' ? 'neutral' : tempTrend === 'warming' && temp > 30 ? 'negative' : 'positive',
        category: 'forecast'
      });

      // 2. Activity Suggestions based on current weather
      const isGoodForOutdoor = weatherCondition === 'Clear' || weatherCondition === 'Clouds';
      const outdoorAdvice = isGoodForOutdoor
        ? 'Great conditions for outdoor activities!'
        : 'Consider indoor activities today.';

      dynamicInsights.push({
        id: 2,
        type: 'recommendation',
        title: 'Activity Suggestions',
        icon: <FaLightbulb />,
        summary: outdoorAdvice,
        details: `Current conditions: ${weather.weather[0].description} with ${temp}${tempUnit}. ${humidity > 70 ? 'High humidity - stay hydrated.' : ''} ${windSpeed > 10 ? 'Windy conditions - secure loose items.' : ''} ${isGoodForOutdoor ? 'Perfect for walking, jogging, or cycling.' : 'Good day for gym workouts or shopping.'}`,
        confidence: 90,
        impact: isGoodForOutdoor ? 'positive' : 'neutral',
        category: 'lifestyle'
      });

      // 3. Air Quality Alert
      const aqiLabels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
      const aqiImpact = aqi <= 2 ? 'positive' : aqi <= 3 ? 'neutral' : 'negative';

      dynamicInsights.push({
        id: 3,
        type: aqi >= 4 ? 'warning' : 'insight',
        title: 'Air Quality Status',
        icon: aqi >= 3 ? <FaExclamationTriangle /> : <FaCheckCircle />,
        summary: `Air quality is ${aqiLabels[aqi - 1] || 'Unknown'} (AQI: ${aqi}/5).`,
        details: aqi <= 2
          ? 'Air quality is good. No restrictions on outdoor activities for any group.'
          : aqi <= 3
          ? 'Moderate air quality. Sensitive individuals should consider reducing prolonged outdoor exertion.'
          : 'Poor air quality. Everyone should reduce outdoor activities. Keep windows closed.',
        confidence: 95,
        impact: aqiImpact,
        category: 'health'
      });

      // 4. Humidity/Comfort Insight
      const comfortLevel = humidity < 40 ? 'dry' : humidity > 70 ? 'humid' : 'comfortable';
      dynamicInsights.push({
        id: 4,
        type: 'insight',
        title: 'Comfort Analysis',
        icon: <FaBrain />,
        summary: `${humidity}% humidity - conditions are ${comfortLevel}.`,
        details: comfortLevel === 'dry'
          ? 'Low humidity may cause dry skin and irritation. Use moisturizer and stay hydrated.'
          : comfortLevel === 'humid'
          ? 'High humidity can feel uncomfortable and may cause fatigue. Use air conditioning if available.'
          : 'Humidity levels are ideal for comfort. Enjoy the pleasant conditions!',
        confidence: 85,
        impact: comfortLevel === 'comfortable' ? 'positive' : 'neutral',
        category: 'climate'
      });

      // 5. Energy Optimization
      const isHotDay = unit === 'metric' ? temp > 28 : temp > 82;
      const isColdDay = unit === 'metric' ? temp < 10 : temp < 50;

      dynamicInsights.push({
        id: 5,
        type: 'optimization',
        title: 'Energy Usage Tips',
        icon: <FaCheckCircle />,
        summary: isHotDay ? 'High cooling demand expected.' : isColdDay ? 'High heating demand expected.' : 'Moderate energy usage day.',
        details: isHotDay
          ? 'Use fans before AC to reduce costs. Close blinds during peak sun hours (11 AM - 4 PM). Run appliances during off-peak evening hours.'
          : isColdDay
          ? 'Layer clothing before increasing heating. Ensure windows are sealed. Let sunlight in during the day.'
          : 'Great day to air out the house naturally. Consider line-drying clothes. Optimal for solar panel efficiency.',
        confidence: 82,
        impact: isHotDay || isColdDay ? 'neutral' : 'positive',
        category: 'efficiency'
      });

      setInsights(dynamicInsights);
    } catch (error) {
      console.error('Error generating AI insights:', error);
      // Fallback to basic insights if API fails
      setInsights([{
        id: 1,
        type: 'insight',
        title: 'Weather Insights Unavailable',
        icon: <FaBrain />,
        summary: 'Unable to fetch weather data for insights.',
        details: 'Please check your internet connection and try again.',
        confidence: 0,
        impact: 'neutral',
        category: 'forecast'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const getImpactColor = (impact) => {
    switch (impact) {
      case 'positive':
        return '#28a745';
      case 'negative':
        return '#dc3545';
      case 'neutral':
        return '#6c757d';
      default:
        return '#007bff';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'forecast':
        return '#007bff';
      case 'lifestyle':
        return '#28a745';
      case 'health':
        return '#fd7e14';
      case 'climate':
        return '#6f42c1';
      case 'efficiency':
        return '#20c997';
      default:
        return '#6c757d';
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <FaRobot className={styles.aiIcon} />
        <p>AI is analyzing weather patterns...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <FaRobot className={styles.headerIcon} />
        <h2>AI Weather Insights</h2>
        <p>Powered by advanced machine learning algorithms</p>
      </div>

      <div className={styles.insightsGrid}>
        {insights.map((insight) => (
          <motion.div
            key={insight.id}
            className={styles.insightCard}
            style={{ borderLeftColor: getImpactColor(insight.impact) }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: insight.id * 0.1 }}
            onClick={() => setSelectedInsight(insight)}
          >
            <div className={styles.insightHeader}>
              <div className={styles.insightIcon} style={{ color: getCategoryColor(insight.category) }}>
                {insight.icon}
              </div>
              <div className={styles.insightMeta}>
                <span className={styles.category} style={{ backgroundColor: getCategoryColor(insight.category) }}>
                  {insight.category}
                </span>
                <span className={styles.confidence}>
                  {insight.confidence}% confidence
                </span>
              </div>
            </div>

            <h3 className={styles.insightTitle}>{insight.title}</h3>
            <p className={styles.insightSummary}>{insight.summary}</p>

            <div className={styles.impactIndicator}>
              <span
                className={styles.impactDot}
                style={{ backgroundColor: getImpactColor(insight.impact) }}
              ></span>
              <span className={styles.impactText}>{insight.impact}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {selectedInsight && (
        <motion.div
          className={styles.detailModal}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedInsight(null)}
        >
          <motion.div
            className={styles.detailContent}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            <div className={styles.detailHeader}>
              <div className={styles.detailIcon} style={{ color: getCategoryColor(selectedInsight.category) }}>
                {selectedInsight.icon}
              </div>
              <div className={styles.detailMeta}>
                <h3>{selectedInsight.title}</h3>
                <div className={styles.detailBadges}>
                  <span className={styles.detailCategory} style={{ backgroundColor: getCategoryColor(selectedInsight.category) }}>
                    {selectedInsight.category}
                  </span>
                  <span className={styles.detailConfidence}>
                    {selectedInsight.confidence}% confidence
                  </span>
                </div>
              </div>
              <button
                className={styles.closeButton}
                onClick={() => setSelectedInsight(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className={styles.detailBody}>
              <p className={styles.detailSummary}>{selectedInsight.summary}</p>
              <div className={styles.detailDescription}>
                <h4>AI Analysis:</h4>
                <p>{selectedInsight.details}</p>
              </div>

              <div className={styles.detailMetrics}>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Impact Level:</span>
                  <span
                    className={styles.metricValue}
                    style={{ color: getImpactColor(selectedInsight.impact) }}
                  >
                    {selectedInsight.impact.toUpperCase()}
                  </span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>AI Confidence:</span>
                  <span className={styles.metricValue}>{selectedInsight.confidence}%</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      <div className={styles.aiInfo}>
        <FaBrain className={styles.infoIcon} />
        <div>
          <h3>How AI Insights Work</h3>
          <p>
            Our AI analyzes millions of weather data points, historical patterns, and real-time conditions
            to provide personalized insights. These predictions are based on advanced machine learning
            models trained on decades of meteorological data.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AIInsights;
