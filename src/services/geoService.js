import { geohashForLocation, geohashQueryBounds, distanceBetween } from 'geofire-common';

/**
 * Generate a geohash for a given latitude and longitude
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {string} Geohash string
 */
export const createGeohash = (lat, lon) => {
  return geohashForLocation([lat, lon]);
};

/**
 * Get query bounds for nearby search
 * @param {number} lat - Center latitude
 * @param {number} lon - Center longitude
 * @param {number} radiusKm - Radius in kilometers
 * @returns {Array} Array of [start, end] geohash bounds
 */
export const getGeohashBounds = (lat, lon, radiusKm) => {
  const radiusMeters = radiusKm * 1000;
  return geohashQueryBounds([lat, lon], radiusMeters);
};

/**
 * Calculate distance between two points in kilometers
 * @param {number} lat1 - First point latitude
 * @param {number} lon1 - First point longitude
 * @param {number} lat2 - Second point latitude
 * @param {number} lon2 - Second point longitude
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const distanceMeters = distanceBetween([lat1, lon1], [lat2, lon2]);
  return distanceMeters / 1000; // Convert to kilometers
};

/**
 * Filter posts by actual distance (geohash queries can return false positives)
 * @param {Array} posts - Array of posts with location data
 * @param {number} centerLat - Center point latitude
 * @param {number} centerLon - Center point longitude
 * @param {number} radiusKm - Maximum distance in kilometers
 * @returns {Array} Filtered posts within the radius
 */
export const filterByDistance = (posts, centerLat, centerLon, radiusKm) => {
  return posts.filter(post => {
    if (!post.location?.lat || !post.location?.lon) return false;
    const distance = calculateDistance(
      centerLat,
      centerLon,
      post.location.lat,
      post.location.lon
    );
    return distance <= radiusKm;
  }).map(post => ({
    ...post,
    distance: calculateDistance(
      centerLat,
      centerLon,
      post.location.lat,
      post.location.lon
    )
  }));
};

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export const formatDistance = (distanceKm) => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m away`;
  }
  return `${distanceKm.toFixed(1)}km away`;
};

/**
 * Default search radius options in kilometers
 */
export const RADIUS_OPTIONS = [
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
  { value: 25, label: '25 km' },
  { value: 50, label: '50 km' },
  { value: 100, label: '100 km' }
];

export const DEFAULT_RADIUS_KM = 25;
