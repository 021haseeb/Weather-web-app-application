import { supabase, STORAGE_BUCKET } from '../supabase';
import imageCompression from 'browser-image-compression';

/**
 * Compress an image file before upload
 * @param {File} file - Image file to compress
 * @returns {Promise<File>} Compressed image file
 */
export const compressImage = async (file) => {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg'
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Error compressing image:', error);
    throw error;
  }
};

/**
 * Upload an image to Supabase Storage
 * @param {File} file - Image file to upload
 * @param {string} userId - User ID
 * @param {string} postId - Post ID
 * @returns {Promise<{url: string, path: string}>} Public URL and storage path
 */
export const uploadImage = async (file, userId, postId) => {
  try {
    // Compress the image first
    const compressedFile = await compressImage(file);

    // Create unique storage path
    const storagePath = `${userId}/${postId}/image.jpg`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, compressedFile, {
        contentType: 'image/jpeg',
        upsert: true
      });

    if (error) {
      console.error('Supabase upload error:', error);
      throw error;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    return {
      url: urlData.publicUrl,
      path: storagePath
    };
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

/**
 * Delete an image from Supabase Storage
 * @param {string} storagePath - Path to the image in storage
 * @returns {Promise<void>}
 */
export const deleteImage = async (storagePath) => {
  try {
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storagePath]);

    if (error) {
      console.error('Error deleting image:', error);
      throw error;
    }
  } catch (error) {
    // Ignore "not found" errors
    if (!error.message?.includes('not found')) {
      console.error('Error deleting image:', error);
      throw error;
    }
  }
};

/**
 * Create a thumbnail from an image file
 * @param {File} file - Image file
 * @param {number} maxSize - Maximum dimension
 * @returns {Promise<Blob>} Thumbnail blob
 */
export const createThumbnail = async (file, maxSize = 400) => {
  const options = {
    maxSizeMB: 0.1,
    maxWidthOrHeight: maxSize,
    useWebWorker: true,
    fileType: 'image/jpeg'
  };

  try {
    const thumbnail = await imageCompression(file, options);
    return thumbnail;
  } catch (error) {
    console.error('Error creating thumbnail:', error);
    throw error;
  }
};

/**
 * Convert a File to a data URL for preview
 * @param {File} file - Image file
 * @returns {Promise<string>} Data URL
 */
export const fileToDataUrl = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Validate image file
 * @param {File} file - File to validate
 * @returns {{valid: boolean, error?: string}}
 */
export const validateImageFile = (file) => {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 10 * 1024 * 1024; // 10MB before compression

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Please select a valid image file (JPEG, PNG, GIF, or WebP)' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'Image size must be less than 10MB' };
  }

  return { valid: true };
};
