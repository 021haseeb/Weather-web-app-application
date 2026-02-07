import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { FaCloud, FaCloudRain, FaBolt, FaSnowflake, FaSmog, FaSun } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import styles from './WeatherMap.module.css';

const WeatherMap = ({ location }) => {
  const [mapLayers, setMapLayers] = useState([]);
  const [selectedLayer, setSelectedLayer] = useState('precipitation');
  const [loading, setLoading] = useState(true);

  const layers = [
    { id: 'precipitation', name: 'Precipitation', icon: <FaCloudRain /> },
    { id: 'clouds', name: 'Clouds', icon: <FaCloud /> },
    { id: 'temperature', name: 'Temperature', icon: <FaSun /> },
    { id: 'wind', name: 'Wind', icon: <FaBolt /> },
  ];

  useEffect(() => {
    // Mock weather map data
    const mockLayers = layers.map(layer => ({
      ...layer,
      data: Array.from({ length: 20 }, (_, i) => ({
        id: i,
        lat: (location?.lat || 40.7128) + (Math.random() - 0.5) * 10,
        lon: (location?.lon || -74.0060) + (Math.random() - 0.5) * 10,
        value: Math.random() * 100,
        description: `${layer.name} intensity: ${Math.round(Math.random() * 100)}%`
      }))
    }));
    setMapLayers(mockLayers);
    setLoading(false);
  }, [location]);

  const getMarkerIcon = (layerId, value) => {
    const intensity = value / 100;
    let icon, color;

    switch (layerId) {
      case 'precipitation':
        icon = <FaCloudRain />;
        color = intensity > 0.7 ? '#0066cc' : intensity > 0.4 ? '#3399ff' : '#99ccff';
        break;
      case 'clouds':
        icon = <FaCloud />;
        color = intensity > 0.7 ? '#666666' : intensity > 0.4 ? '#999999' : '#cccccc';
        break;
      case 'temperature':
        icon = <FaSun />;
        color = intensity > 0.7 ? '#ff6600' : intensity > 0.4 ? '#ffaa00' : '#ffdd00';
        break;
      case 'wind':
        icon = <FaBolt />;
        color = intensity > 0.7 ? '#cc0000' : intensity > 0.4 ? '#ff3300' : '#ff9966';
        break;
      default:
        icon = <FaCloud />;
        color = '#666666';
    }

    return { icon, color };
  };

  const MapController = () => {
    const map = useMap();

    useEffect(() => {
      if (location) {
        map.setView([location.lat, location.lon], 8);
      }
    }, [location, map]);

    return null;
  };

  if (loading) {
    return (
      <motion.div
        className={styles.loading}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <motion.div
          className={styles.spinner}
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        ></motion.div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          Loading weather map...
        </motion.p>
      </motion.div>
    );
  }

  const currentLayerData = mapLayers.find(layer => layer.id === selectedLayer);

  return (
    <motion.div
      className={styles.container}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <motion.div
        className={styles.header}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <motion.h2
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          Weather Map
        </motion.h2>
        <motion.div
          className={styles.layerSelector}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          {layers.map((layer, index) => (
            <motion.button
              key={layer.id}
              className={`${styles.layerButton} ${selectedLayer === layer.id ? styles.active : ''}`}
              onClick={() => setSelectedLayer(layer.id)}
              whileHover={{
                scale: 1.05,
                boxShadow: "0 8px 25px rgba(0,0,0,0.15)"
              }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.5 + index * 0.1,
                duration: 0.4,
                type: "spring",
                stiffness: 300
              }}
            >
              <motion.div
                animate={selectedLayer === layer.id ? {
                  rotate: [0, -10, 10, -10, 0],
                  scale: [1, 1.1, 1.1, 1.1, 1]
                } : {}}
                transition={{ duration: 0.6 }}
              >
                {layer.icon}
              </motion.div>
              <span>{layer.name}</span>
            </motion.button>
          ))}
        </motion.div>
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedLayer}
          className={styles.mapContainer}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <MapContainer
            center={[location?.lat || 40.7128, location?.lon || -74.0060]}
            zoom={8}
            style={{ height: '500px', width: '100%' }}
            className={styles.map}
          >
          <MapController />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <TileLayer
            url={`https://tile.openweathermap.org/map/${selectedLayer}/{z}/{x}/{y}.png?appid=${import.meta.env.VITE_OPENWEATHERMAP_API_KEY || 'YOUR_API_KEY_HERE'}`}
            attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
            opacity={0.7}
          />
            <AnimatePresence>
              {currentLayerData?.data.map((point, index) => {
                const { icon, color } = getMarkerIcon(selectedLayer, point.value);
                return (
                  <motion.div
                    key={`${selectedLayer}-${point.id}`}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    transition={{
                      delay: index * 0.05,
                      duration: 0.4,
                      type: "spring",
                      stiffness: 200
                    }}
                  >
                    <Marker
                      position={[point.lat, point.lon]}
                      icon={L.divIcon({
                        html: `<div style="color: ${color}; font-size: 20px; animation: pulse 2s infinite;">${icon.props.children}</div>`,
                        className: styles.customMarker,
                        iconSize: [30, 30],
                        iconAnchor: [15, 15],
                      })}
                    >
                      <Popup>
                        <motion.div
                          className={styles.popup}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <h4>{currentLayerData.name} Data</h4>
                          <p>{point.description}</p>
                          <p>Coordinates: {point.lat.toFixed(2)}, {point.lon.toFixed(2)}</p>
                        </motion.div>
                      </Popup>
                    </Marker>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </MapContainer>
        </motion.div>
      </AnimatePresence>

      <motion.div
        className={styles.legend}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <motion.h3
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7, duration: 0.4 }}
        >
          Legend
        </motion.h3>
        <motion.div
          className={styles.legendItems}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          {[
            { color: '#99ccff', label: 'Low Intensity' },
            { color: '#3399ff', label: 'Medium Intensity' },
            { color: '#0066cc', label: 'High Intensity' }
          ].map((item, index) => (
            <motion.div
              key={item.label}
              className={styles.legendItem}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: 0.9 + index * 0.1,
                duration: 0.4,
                type: "spring",
                stiffness: 300
              }}
              whileHover={{ scale: 1.1 }}
            >
              <motion.div
                className={styles.legendColor}
                style={{ backgroundColor: item.color }}
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(153, 204, 255, 0.7)",
                    "0 0 0 10px rgba(153, 204, 255, 0)",
                    "0 0 0 0 rgba(153, 204, 255, 0)"
                  ]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              ></motion.div>
              <span>{item.label}</span>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <motion.div
        className={styles.info}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.5 }}
      >
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.5 }}
          whileHover={{ scale: 1.02 }}
        >
          This interactive weather map shows real-time {selectedLayer} data.
          Click on markers to see detailed information.
        </motion.p>
      </motion.div>
    </motion.div>
  );
};

export default WeatherMap;
