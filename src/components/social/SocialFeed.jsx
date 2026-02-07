import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  MapPin,
  Clock,
  TrendingUp,
  Loader2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/Tabs';
import { Modal } from '../ui/Modal';
import { PostCard } from './PostCard';
import { CreatePost } from './CreatePost';
import { CommentSection } from './CommentSection';
import {
  getPosts,
  getNearbyPosts,
  toggleReaction,
  getUserReaction,
  addComment,
  getComments,
  deletePost,
  deleteComment
} from '../../services/socialService';
import { RADIUS_OPTIONS, DEFAULT_RADIUS_KM } from '../../services/geoService';
import styles from './SocialFeed.module.css';

const SocialFeed = ({ location, unit = 'metric', weather }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // State
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('nearby');
  const [radius, setRadius] = useState(DEFAULT_RADIUS_KM);
  const [userReactions, setUserReactions] = useState({});

  // Modal states
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Fetch posts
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
        fetchedPosts = result.posts.sort((a, b) => b.reactionCount - a.reactionCount);
      }

      setPosts(fetchedPosts);

      // Fetch user reactions
      if (user) {
        const reactions = {};
        for (const post of fetchedPosts.slice(0, 20)) {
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

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Handle reaction
  const handleReact = async (postId, reaction) => {
    if (!user) {
      alert('Please sign in to react');
      return;
    }

    try {
      const result = await toggleReaction(postId, user.uid, reaction);

      // Update local state
      setUserReactions((prev) => {
        if (result.action === 'removed') {
          const { [postId]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [postId]: reaction };
      });

      setPosts((prev) =>
        prev.map((post) => {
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
        })
      );
    } catch (err) {
      console.error('Error toggling reaction:', err);
    }
  };

  // Handle delete post
  const handleDeletePost = async (postId) => {
    if (!user) return;

    try {
      await deletePost(postId, user.uid);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      console.error('Error deleting post:', err);
      alert('Failed to delete post');
    }
  };

  // Handle create post
  const handleCreatePost = async (postData) => {
    if (!user) {
      alert('Please sign in to create a post');
      return;
    }

    const { createPost } = await import('../../services/socialService');

    await createPost({
      ...postData,
      user: {
        uid: user.uid,
        displayName: user.displayName,
        photoURL: user.photoURL
      },
      location
    });

    await fetchPosts();
  };

  // Handle comments
  const handleOpenComments = async (postId) => {
    setSelectedPostId(postId);
    setLoadingComments(true);

    try {
      const postComments = await getComments(postId);
      setComments(postComments);
    } catch (err) {
      console.error('Error loading comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddComment = async (postId, content) => {
    if (!user) return;

    const commentId = await addComment(postId, user, content);

    // Update local comments
    setComments((prev) => [
      ...prev,
      {
        id: commentId,
        postId,
        userId: user.uid,
        userName: user.displayName,
        userPhotoURL: user.photoURL,
        content,
        createdAt: new Date()
      }
    ]);

    // Update post comment count
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, commentCount: post.commentCount + 1 }
          : post
      )
    );
  };

  const handleDeleteComment = async (commentId, postId) => {
    if (!user) return;

    await deleteComment(commentId, postId, user.uid);

    setComments((prev) => prev.filter((c) => c.id !== commentId));

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, commentCount: Math.max(0, post.commentCount - 1) }
          : post
      )
    );
  };

  const selectedPost = posts.find((p) => p.id === selectedPostId);

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Community</h1>
        <p className={styles.subtitle}>
          See what others are sharing about the weather
        </p>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className={styles.tabs}>
        <div className={styles.tabsHeader}>
          <TabsList>
            <TabsTrigger value="nearby">
              <MapPin className="h-4 w-4 mr-1" />
              Nearby
            </TabsTrigger>
            <TabsTrigger value="recent">
              <Clock className="h-4 w-4 mr-1" />
              Recent
            </TabsTrigger>
            <TabsTrigger value="popular">
              <TrendingUp className="h-4 w-4 mr-1" />
              Popular
            </TabsTrigger>
          </TabsList>

          {activeTab === 'nearby' && (
            <select
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className={styles.radiusSelect}
            >
              {RADIUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={fetchPosts}
            disabled={loading}
            title="Refresh"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* Content */}
        <div className={styles.feed}>
          {loading ? (
            <div className={styles.loadingState}>
              <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
              <p>Loading posts...</p>
            </div>
          ) : error ? (
            <div className={styles.errorState}>
              <AlertCircle className="h-8 w-8 text-[var(--destructive)]" />
              <p>{error}</p>
              <Button variant="outline" onClick={fetchPosts}>
                Try Again
              </Button>
            </div>
          ) : posts.length === 0 ? (
            <div className={styles.emptyState}>
              <MapPin className="h-12 w-12 text-[var(--muted-foreground)]" />
              <h3>No posts yet</h3>
              <p>
                {activeTab === 'nearby'
                  ? 'Be the first to share weather in your area!'
                  : 'No posts to show. Create one!'}
              </p>
              {user && (
                <Button onClick={() => setShowCreatePost(true)}>
                  Create Post
                </Button>
              )}
            </div>
          ) : (
            <div className={styles.postsList}>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  userReaction={userReactions[post.id]}
                  onReact={handleReact}
                  onDelete={handleDeletePost}
                  onCommentClick={handleOpenComments}
                  currentUserId={user?.uid}
                  unit={unit}
                />
              ))}
            </div>
          )}
        </div>
      </Tabs>

      {/* Floating Action Button */}
      {user && (
        <button
          onClick={() => setShowCreatePost(true)}
          className={styles.fab}
          title="Create post"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Sign in prompt */}
      {!user && (
        <Card className={styles.signInPrompt}>
          <p>Sign in to create posts and interact with the community</p>
        </Card>
      )}

      {/* Create Post Modal */}
      <CreatePost
        isOpen={showCreatePost}
        onClose={() => setShowCreatePost(false)}
        onSubmit={handleCreatePost}
        location={location}
        weather={weather}
        unit={unit}
      />

      {/* Comments Modal */}
      <Modal
        isOpen={!!selectedPostId}
        onClose={() => setSelectedPostId(null)}
        title="Comments"
        size="md"
      >
        {selectedPost && (
          <div className="space-y-4">
            {/* Post preview */}
            <div className="p-3 bg-[var(--secondary)] rounded-lg">
              <p className="font-medium">{selectedPost.userName}</p>
              {selectedPost.content && (
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  {selectedPost.content}
                </p>
              )}
            </div>

            {/* Comments */}
            <CommentSection
              postId={selectedPostId}
              comments={comments}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              currentUserId={user?.uid}
              loading={loadingComments}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SocialFeed;
