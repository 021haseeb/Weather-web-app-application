import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  getFirestore,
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
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);

// Re-export Firestore utilities for use in services
export {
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
  startAfter,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
};

// Auth providers
export const googleProvider = new GoogleAuthProvider();

// Auth functions
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
};

export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};

// Firestore functions for weather app
export const saveFavoriteLocation = async (userId, location) => {
  try {
    const docRef = await addDoc(collection(db, 'favorites'), {
      userId,
      location,
      createdAt: new Date(),
      lastAccessed: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving favorite location:', error);
    throw error;
  }
};

export const getFavoriteLocations = async (userId) => {
  try {
    const q = query(
      collection(db, 'favorites'),
      where('userId', '==', userId),
      orderBy('lastAccessed', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting favorite locations:', error);
    throw error;
  }
};

export const updateFavoriteLocation = async (favoriteId, updates) => {
  try {
    const docRef = doc(db, 'favorites', favoriteId);
    await updateDoc(docRef, { ...updates, lastAccessed: new Date() });
  } catch (error) {
    console.error('Error updating favorite location:', error);
    throw error;
  }
};

export const deleteFavoriteLocation = async (favoriteId) => {
  try {
    await deleteDoc(doc(db, 'favorites', favoriteId));
  } catch (error) {
    console.error('Error deleting favorite location:', error);
    throw error;
  }
};

export const saveWeatherHistory = async (userId, weatherData) => {
  try {
    const docRef = await addDoc(collection(db, 'weatherHistory'), {
      userId,
      weatherData,
      timestamp: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving weather history:', error);
    throw error;
  }
};

export const getWeatherHistory = async (userId, limitCount = 10) => {
  try {
    const q = query(
      collection(db, 'weatherHistory'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting weather history:', error);
    throw error;
  }
};

export const saveUserSettings = async (userId, settings) => {
  try {
    const q = query(collection(db, 'userSettings'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Update existing settings
      const docRef = doc(db, 'userSettings', querySnapshot.docs[0].id);
      await updateDoc(docRef, { ...settings, updatedAt: new Date() });
    } else {
      // Create new settings
      await addDoc(collection(db, 'userSettings'), {
        userId,
        ...settings,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error saving user settings:', error);
    throw error;
  }
};

export const getUserSettings = async (userId) => {
  try {
    const q = query(collection(db, 'userSettings'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting user settings:', error);
    throw error;
  }
};

export const saveChatMessage = async (userId, message, response) => {
  try {
    const docRef = await addDoc(collection(db, 'chatHistory'), {
      userId,
      message,
      response,
      timestamp: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving chat message:', error);
    throw error;
  }
};

export const getChatHistory = async (userId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'chatHistory'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).reverse();
  } catch (error) {
    console.error('Error getting chat history:', error);
    throw error;
  }
};

export default app;
