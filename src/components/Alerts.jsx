import React, { useState, useEffect } from 'react';
import { FaExclamationTriangle, FaInfoCircle, FaTimes, FaBell, FaBellSlash } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './Alerts.module.css';

const Alerts = ({ location, language }) => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    fetchAlerts();
    checkNotificationPermission();
  }, [location]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHERMAP_API_KEY;
      const lat = location?.lat || 40.7128;
      const lon = location?.lon || -74.0060;

      // Try to fetch alerts from OpenWeatherMap One Call API
      // Note: Alerts may require a paid subscription on some plans
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,daily&appid=${API_KEY}`
      );
      const data = await response.json();

      if (data.alerts && data.alerts.length > 0) {
        // Transform API alerts to our format
        const formattedAlerts = data.alerts.map((alert, index) => ({
          id: index + 1,
          type: getAlertType(alert.event),
          title: alert.event,
          description: alert.description,
          startTime: new Date(alert.start * 1000),
          endTime: new Date(alert.end * 1000),
          areas: [alert.sender_name || 'Your Area'],
          instructions: alert.description.includes('seek shelter') ? 'Seek shelter immediately.' :
                        alert.description.includes('avoid') ? 'Follow safety guidelines.' :
                        'Stay informed and take precautions.',
          source: alert.sender_name || 'Weather Service'
        }));
        setAlerts(formattedAlerts);
      } else {
        // No active alerts
        setAlerts([]);
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
      // On API error, show no alerts rather than fake ones
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const getAlertType = (eventName) => {
    const name = eventName.toLowerCase();
    if (name.includes('warning') || name.includes('severe') || name.includes('tornado') || name.includes('hurricane')) {
      return 'severe';
    } else if (name.includes('watch') || name.includes('flood') || name.includes('storm')) {
      return 'watch';
    }
    return 'advisory';
  };

  const checkNotificationPermission = () => {
    if ('Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
    }
  };

  const dismissAlert = (alertId) => {
    setAlerts(alerts.filter(alert => alert.id !== alertId));
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'severe':
        return <FaExclamationTriangle className={styles.severeIcon} />;
      case 'watch':
        return <FaExclamationTriangle className={styles.watchIcon} />;
      case 'advisory':
        return <FaInfoCircle className={styles.advisoryIcon} />;
      default:
        return <FaInfoCircle />;
    }
  };

  const getAlertColor = (type) => {
    switch (type) {
      case 'severe':
        return '#dc3545';
      case 'watch':
        return '#fd7e14';
      case 'advisory':
        return '#007bff';
      default:
        return '#6c757d';
    }
  };

  const formatTime = (date) => {
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading weather alerts...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Weather Alerts</h2>
        <div className={styles.notificationToggle}>
          <button
            onClick={notificationsEnabled ? () => setNotificationsEnabled(false) : requestNotificationPermission}
            className={`${styles.notificationButton} ${notificationsEnabled ? styles.enabled : ''}`}
            title={notificationsEnabled ? 'Disable notifications' : 'Enable notifications'}
          >
            {notificationsEnabled ? <FaBell /> : <FaBellSlash />}
            <span>{notificationsEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className={styles.noAlerts}>
          <FaInfoCircle className={styles.noAlertsIcon} />
          <h3>No active weather alerts</h3>
          <p>Your area is currently free of severe weather warnings.</p>
        </div>
      ) : (
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              className={styles.alertCard}
              style={{ borderLeftColor: getAlertColor(alert.type) }}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              <div className={styles.alertHeader}>
                <div className={styles.alertIcon}>
                  {getAlertIcon(alert.type)}
                </div>
                <div className={styles.alertTitle}>
                  <h3>{alert.title}</h3>
                  <span className={styles.alertType}>{alert.type.toUpperCase()}</span>
                </div>
                <button
                  onClick={() => dismissAlert(alert.id)}
                  className={styles.dismissButton}
                  aria-label="Dismiss alert"
                >
                  <FaTimes />
                </button>
              </div>

              <div className={styles.alertContent}>
                <p className={styles.description}>{alert.description}</p>

                <div className={styles.alertDetails}>
                  <div className={styles.detail}>
                    <strong>Areas:</strong> {alert.areas.join(', ')}
                  </div>
                  <div className={styles.detail}>
                    <strong>Start:</strong> {formatTime(alert.startTime)}
                  </div>
                  <div className={styles.detail}>
                    <strong>End:</strong> {formatTime(alert.endTime)}
                  </div>
                  <div className={styles.detail}>
                    <strong>Source:</strong> {alert.source}
                  </div>
                </div>

                <div className={styles.instructions}>
                  <h4>Instructions:</h4>
                  <p>{alert.instructions}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      )}

      <div className={styles.alertLegend}>
        <h3>Alert Types</h3>
        <div className={styles.legendItems}>
          <div className={styles.legendItem}>
            <FaExclamationTriangle className={styles.severeIcon} />
            <span>Severe: Immediate danger</span>
          </div>
          <div className={styles.legendItem}>
            <FaExclamationTriangle className={styles.watchIcon} />
            <span>Watch: Conditions possible</span>
          </div>
          <div className={styles.legendItem}>
            <FaInfoCircle className={styles.advisoryIcon} />
            <span>Advisory: Be aware</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Alerts;
