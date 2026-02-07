import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getPosts,
  getNearbyPosts,
  subscribeToRecentPosts,
  createPost,
  deletePost,
  toggleReaction,
  getUserReaction,
  addComment,
  getComments,
  deleteComment,
  REACTIONS
} from '../services/socialService';
import { DEFAULT_RADIUS_KM } from '../services/geoService';

const SocialContext = createContext(null);

export const useSocial = () => {
  const context = useContext(SocialContext);
  if (!context) {
    throw new Error('useSocial must be used within a SocialProvider');
  }
  return context;
};

export const SocialProvider = ({ children, location }) => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('nearby'); // 'nearby' | 'recent' | 'popular'
  const [radius, setRadius] = useState(DEFAULT_RADIUS_KM);
  const [userReactions, setUserReactions] = useState({});

  // Fetch posts based on active tab
  const fetchPosts = useCallback(async () => {
    if (!location?.lat || !location?.lon) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let fetchedPosts = [];

      if (activeTab === 'nearby') {
        fetchedPosts = await getNearbyPosts(location.lat, location.lon, radius);
      } else if (activeTab === 'recent') {
        const result = await getPosts({ limitCount: 30 });
        fetchedPosts = result.posts;
      } else if (activeTab === 'popular') {
        const result = await getPosts({ limitCount: 30 });
        // Sort by reaction count
        fetchedPosts = result.posts.sort((a, b) => b.reactionCount - a.reactionCount);
      }

      setPosts(fetchedPosts);

      // Fetch user reactions for all posts
      if (user) {
        const reactions = {};
        for (const post of fetchedPosts) {
          const reaction = await getUserReaction(post.id, user.uid);
          if (reaction) {
            reactions[post.id] = reaction;
          }
        }
        setUserReactions(reactions);
      }
    } catch (err) {
      console.error('Error fetching posts:', err);
      setError('Failed to load posts. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [location, activeTab, radius, user]);

  // Fetch posts when dependencies change
  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Subscribe to real-time updates for recent tab
  useEffect(() => {
    if (activeTab !== 'recent') return;

    const unsubscribe = subscribeToRecentPosts((newPosts) => {
      setPosts(newPosts);
    });

    return () => unsubscribe();
  }, [activeTab]);

  // Create a new post
  const handleCreatePost = useCallback(async (postData) => {
    if (!user) {
      throw new Error('You must be signed in to create a post');
    }

    try {
      const postId = await createPost({
        ...postData,
        user: {
          uid: user.uid,
          displayName: user.displayName,
          photoURL: user.photoURL
        },
        location
      });

      // Refresh posts
      await fetchPosts();
      return postId;
    } catch (err) {
      console.error('Error creating post:', err);
      throw err;
    }
  }, [user, location, fetchPosts]);

  // Delete a post
  const handleDeletePost = useCallback(async (postId) => {
    if (!user) {
      throw new Error('You must be signed in to delete a post');
    }

    try {
      await deletePost(postId, user.uid);
      setPosts(prev => prev.filter(p => p.id !== postId));
    } catch (err) {
      console.error('Error deleting post:', err);
      throw err;
    }
  }, [user]);

  // Toggle reaction on a post
  const handleToggleReaction = useCallback(async (postId, reaction) => {
    if (!user) {
      throw new Error('You must be signed in to react');
    }

    try {
      const result = await toggleReaction(postId, user.uid, reaction);

      // Update local state optimistically
      setUserReactions(prev => {
        if (result.action === 'removed') {
          const { [postId]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [postId]: reaction };
      });

      // Update post reactions in state
      setPosts(prev => prev.map(post => {
        if (post.id !== postId) return post;

        const newReactions = { ...post.reactions };
        if (result.action === 'removed') {
          newReactions[reaction] = Math.max(0, (newReactions[reaction] || 0) - 1);
          return { ...post, reactions: newReactions, reactionCount: post.reactionCount - 1 };
        } else if (result.action === 'changed') {
          const oldReaction = userReactions[postId];
          if (oldReaction) {
            newReactions[oldReaction] = Math.max(0, (newReactions[oldReaction] || 0) - 1);
          }
          newReactions[reaction] = (newReactions[reaction] || 0) + 1;
          return { ...post, reactions: newReactions };
        } else {
          newReactions[reaction] = (newReactions[reaction] || 0) + 1;
          return { ...post, reactions: newReactions, reactionCount: post.reactionCount + 1 };
        }
      }));

      return result;
    } catch (err) {
      console.error('Error toggling reaction:', err);
      throw err;
    }
  }, [user, userReactions]);

  // Add a comment
  const handleAddComment = useCallback(async (postId, content) => {
    if (!user) {
      throw new Error('You must be signed in to comment');
    }

    try {
      const commentId = await addComment(postId, user, content);

      // Update post comment count
      setPosts(prev => prev.map(post => {
        if (post.id !== postId) return post;
        return { ...post, commentCount: post.commentCount + 1 };
      }));

      return commentId;
    } catch (err) {
      console.error('Error adding comment:', err);
      throw err;
    }
  }, [user]);

  // Get comments for a post
  const handleGetComments = useCallback(async (postId) => {
    try {
      return await getComments(postId);
    } catch (err) {
      console.error('Error getting comments:', err);
      throw err;
    }
  }, []);

  // Delete a comment
  const handleDeleteComment = useCallback(async (commentId, postId) => {
    if (!user) {
      throw new Error('You must be signed in to delete a comment');
    }

    try {
      await deleteComment(commentId, postId, user.uid);

      // Update post comment count
      setPosts(prev => prev.map(post => {
        if (post.id !== postId) return post;
        return { ...post, commentCount: Math.max(0, post.commentCount - 1) };
      }));
    } catch (err) {
      console.error('Error deleting comment:', err);
      throw err;
    }
  }, [user]);

  const value = {
    posts,
    loading,
    error,
    activeTab,
    setActiveTab,
    radius,
    setRadius,
    userReactions,
    reactions: REACTIONS,
    createPost: handleCreatePost,
    deletePost: handleDeletePost,
    toggleReaction: handleToggleReaction,
    addComment: handleAddComment,
    getComments: handleGetComments,
    deleteComment: handleDeleteComment,
    refreshPosts: fetchPosts
  };

  return (
    <SocialContext.Provider value={value}>
      {children}
    </SocialContext.Provider>
  );
};

export default SocialContext;
