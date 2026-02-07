import {
  db,
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  increment,
  onSnapshot,
  serverTimestamp,
  startAfter
} from '../firebase';
import { createGeohash, getGeohashBounds, filterByDistance } from './geoService';
import { uploadImage, deleteImage } from './storageService';

// Available reactions
export const REACTIONS = {
  SUN_LOVE: '☀️❤️',
  RAIN_SAD: '🌧️😢',
  COLD: '❄️🥶',
  RAINBOW: '🌈😍',
  STORM: '⛈️😱',
  NICE: '🌤️👍'
};

// Initial reaction counts
const initialReactions = {
  [REACTIONS.SUN_LOVE]: 0,
  [REACTIONS.RAIN_SAD]: 0,
  [REACTIONS.COLD]: 0,
  [REACTIONS.RAINBOW]: 0,
  [REACTIONS.STORM]: 0,
  [REACTIONS.NICE]: 0
};

/**
 * Create a new post
 * @param {Object} postData - Post data
 * @param {string} postData.type - 'photo' | 'report' | 'checkin'
 * @param {Object} postData.user - User object with uid, displayName, photoURL
 * @param {Object} postData.location - Location object with lat, lon, name, country
 * @param {string} postData.content - Text content
 * @param {File} [postData.imageFile] - Image file for photo posts
 * @param {Object} postData.weatherSnapshot - Current weather data
 * @returns {Promise<string>} Post ID
 */
export const createPost = async (postData) => {
  const { type, user, location, content, imageFile, weatherSnapshot } = postData;

  try {
    // Generate a temporary ID for the image path
    const tempId = Date.now().toString();
    let imageURL = null;
    let imagePath = null;

    // Upload image if provided
    if (imageFile && type === 'photo') {
      const uploadResult = await uploadImage(imageFile, user.uid, tempId);
      imageURL = uploadResult.url;
      imagePath = uploadResult.path;
    }

    // Create geohash for location queries
    const geohash = createGeohash(location.lat, location.lon);

    // Create the post document
    const postDoc = {
      type,
      userId: user.uid,
      userName: user.displayName || 'Anonymous',
      userPhotoURL: user.photoURL || null,
      location: {
        lat: location.lat,
        lon: location.lon,
        name: location.name || 'Unknown Location',
        country: location.country || '',
        geohash
      },
      content: content || '',
      imageURL,
      imagePath,
      weatherSnapshot: weatherSnapshot || null,
      reactions: initialReactions,
      reactionCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      isHidden: false
    };

    const docRef = await addDoc(collection(db, 'posts'), postDoc);

    // Update user profile stats
    await updateUserStats(user.uid, { postCount: increment(1) });

    return docRef.id;
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

/**
 * Get posts by various criteria
 * @param {Object} options - Query options
 * @param {string} [options.type] - Filter by post type
 * @param {string} [options.userId] - Filter by user ID
 * @param {number} [options.limitCount] - Number of posts to fetch
 * @param {Object} [options.lastDoc] - Last document for pagination
 * @returns {Promise<{posts: Array, lastDoc: Object}>}
 */
export const getPosts = async (options = {}) => {
  const { type, userId, limitCount = 20, lastDoc } = options;

  try {
    let q = collection(db, 'posts');
    const constraints = [];

    // Note: Removed isHidden filter to avoid needing composite index
    // Posts are filtered client-side if needed

    if (type) {
      constraints.push(where('type', '==', type));
    }

    if (userId) {
      constraints.push(where('userId', '==', userId));
    }

    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(limit(limitCount));

    if (lastDoc) {
      constraints.push(startAfter(lastDoc));
    }

    q = query(q, ...constraints);
    const snapshot = await getDocs(q);

    const posts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    }));

    const newLastDoc = snapshot.docs[snapshot.docs.length - 1] || null;

    return { posts, lastDoc: newLastDoc };
  } catch (error) {
    console.error('Error getting posts:', error);
    throw error;
  }
};

/**
 * Get nearby posts using geohash queries
 * @param {number} lat - Center latitude
 * @param {number} lon - Center longitude
 * @param {number} radiusKm - Radius in kilometers
 * @param {number} [limitCount] - Max number of posts
 * @returns {Promise<Array>} Posts sorted by distance
 */
export const getNearbyPosts = async (lat, lon, radiusKm, limitCount = 50) => {
  try {
    // Simplified query - fetch recent posts and filter by distance client-side
    // This avoids needing complex composite indexes for geohash queries
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(limitCount * 2) // Fetch more to account for filtering
    );

    const snapshot = await getDocs(q);
    const allPosts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    }));

    // Filter by actual distance and sort
    const nearbyPosts = filterByDistance(allPosts, lat, lon, radiusKm);
    nearbyPosts.sort((a, b) => a.distance - b.distance);

    return nearbyPosts.slice(0, limitCount);
  } catch (error) {
    console.error('Error getting nearby posts:', error);
    throw error;
  }
};

/**
 * Subscribe to real-time post updates
 * @param {Function} callback - Callback function with posts array
 * @param {number} [limitCount] - Number of posts to fetch
 * @returns {Function} Unsubscribe function
 */
export const subscribeToRecentPosts = (callback, limitCount = 20) => {
  const q = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  return onSnapshot(q, (snapshot) => {
    const posts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    }));
    callback(posts);
  }, (error) => {
    console.error('Error in posts subscription:', error);
  });
};

/**
 * Get a single post by ID
 * @param {string} postId - Post ID
 * @returns {Promise<Object|null>} Post data or null
 */
export const getPostById = async (postId) => {
  try {
    const docRef = doc(db, 'posts', postId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...docSnap.data(),
        createdAt: docSnap.data().createdAt?.toDate() || new Date()
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting post:', error);
    throw error;
  }
};

/**
 * Delete a post
 * @param {string} postId - Post ID
 * @param {string} userId - User ID (for verification)
 * @returns {Promise<void>}
 */
export const deletePost = async (postId, userId) => {
  try {
    const post = await getPostById(postId);
    if (!post) throw new Error('Post not found');
    if (post.userId !== userId) throw new Error('Unauthorized');

    // Delete image if exists
    if (post.imagePath) {
      await deleteImage(post.imagePath);
    }

    // Delete the post document
    await deleteDoc(doc(db, 'posts', postId));

    // Update user stats
    await updateUserStats(userId, { postCount: increment(-1) });
  } catch (error) {
    console.error('Error deleting post:', error);
    throw error;
  }
};

/**
 * Toggle a reaction on a post
 * @param {string} postId - Post ID
 * @param {string} userId - User ID
 * @param {string} reaction - Reaction emoji
 * @returns {Promise<{action: string, reaction: string}>}
 */
export const toggleReaction = async (postId, userId, reaction) => {
  try {
    const reactionId = `${postId}_${userId}`;
    const reactionRef = doc(db, 'reactions', reactionId);
    const postRef = doc(db, 'posts', postId);

    const existingReaction = await getDoc(reactionRef);

    if (existingReaction.exists()) {
      const oldReaction = existingReaction.data().reaction;

      if (oldReaction === reaction) {
        // Remove reaction
        await deleteDoc(reactionRef);
        await updateDoc(postRef, {
          [`reactions.${reaction}`]: increment(-1),
          reactionCount: increment(-1)
        });
        return { action: 'removed', reaction };
      } else {
        // Change reaction
        await setDoc(reactionRef, {
          postId,
          userId,
          reaction,
          createdAt: serverTimestamp()
        });
        await updateDoc(postRef, {
          [`reactions.${oldReaction}`]: increment(-1),
          [`reactions.${reaction}`]: increment(1)
        });
        return { action: 'changed', reaction };
      }
    } else {
      // Add new reaction
      await setDoc(reactionRef, {
        postId,
        userId,
        reaction,
        createdAt: serverTimestamp()
      });
      await updateDoc(postRef, {
        [`reactions.${reaction}`]: increment(1),
        reactionCount: increment(1)
      });
      return { action: 'added', reaction };
    }
  } catch (error) {
    console.error('Error toggling reaction:', error);
    throw error;
  }
};

/**
 * Get user's reaction for a post
 * @param {string} postId - Post ID
 * @param {string} userId - User ID
 * @returns {Promise<string|null>} Reaction emoji or null
 */
export const getUserReaction = async (postId, userId) => {
  try {
    const reactionId = `${postId}_${userId}`;
    const reactionRef = doc(db, 'reactions', reactionId);
    const reactionSnap = await getDoc(reactionRef);

    if (reactionSnap.exists()) {
      return reactionSnap.data().reaction;
    }
    return null;
  } catch (error) {
    console.error('Error getting user reaction:', error);
    return null;
  }
};

/**
 * Add a comment to a post
 * @param {string} postId - Post ID
 * @param {Object} user - User object
 * @param {string} content - Comment content
 * @returns {Promise<string>} Comment ID
 */
export const addComment = async (postId, user, content) => {
  try {
    const commentDoc = {
      postId,
      userId: user.uid,
      userName: user.displayName || 'Anonymous',
      userPhotoURL: user.photoURL || null,
      content,
      createdAt: serverTimestamp(),
      isHidden: false
    };

    const docRef = await addDoc(collection(db, 'comments'), commentDoc);

    // Update post comment count
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      commentCount: increment(1)
    });

    return docRef.id;
  } catch (error) {
    console.error('Error adding comment:', error);
    throw error;
  }
};

/**
 * Get comments for a post
 * @param {string} postId - Post ID
 * @param {number} [limitCount] - Number of comments
 * @returns {Promise<Array>} Comments array
 */
export const getComments = async (postId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'comments'),
      where('postId', '==', postId),
      orderBy('createdAt', 'asc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    }));
  } catch (error) {
    console.error('Error getting comments:', error);
    throw error;
  }
};

/**
 * Delete a comment
 * @param {string} commentId - Comment ID
 * @param {string} postId - Post ID
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
export const deleteComment = async (commentId, postId, userId) => {
  try {
    const commentRef = doc(db, 'comments', commentId);
    const commentSnap = await getDoc(commentRef);

    if (!commentSnap.exists()) throw new Error('Comment not found');
    if (commentSnap.data().userId !== userId) throw new Error('Unauthorized');

    await deleteDoc(commentRef);

    // Update post comment count
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      commentCount: increment(-1)
    });
  } catch (error) {
    console.error('Error deleting comment:', error);
    throw error;
  }
};

/**
 * Update or create user profile
 * @param {string} userId - User ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<void>}
 */
export const updateUserStats = async (userId, updates) => {
  try {
    const userRef = doc(db, 'userProfiles', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      await updateDoc(userRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(userRef, {
        postCount: 0,
        totalReactionsReceived: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ...updates
      });
    }
  } catch (error) {
    console.error('Error updating user stats:', error);
  }
};

/**
 * Get user profile
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} User profile or null
 */
export const getUserProfile = async (userId) => {
  try {
    const userRef = doc(db, 'userProfiles', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return {
        id: userSnap.id,
        ...userSnap.data()
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
};
