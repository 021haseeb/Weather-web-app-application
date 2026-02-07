import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Trash2,
  Camera,
  FileText,
  CheckCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { ReactionBar } from './ReactionBar';
import { WeatherBadgeCompact } from './WeatherBadge';
import { formatDistance } from '../../services/geoService';

const PostCard = ({
  post,
  userReaction,
  onReact,
  onDelete,
  onCommentClick,
  currentUserId,
  unit = 'metric',
  className
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const isOwner = currentUserId === post.userId;

  const getPostTypeIcon = (type) => {
    switch (type) {
      case 'photo':
        return <Camera className="h-3 w-3" />;
      case 'report':
        return <FileText className="h-3 w-3" />;
      case 'checkin':
        return <CheckCircle className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const getPostTypeLabel = (type) => {
    switch (type) {
      case 'photo':
        return 'Weather Photo';
      case 'report':
        return 'Community Report';
      case 'checkin':
        return 'Check-in';
      default:
        return 'Post';
    }
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      onDelete(post.id);
    }
    setShowMenu(false);
  };

  return (
    <Card className={cn('overflow-hidden', className)}>
      {/* Header */}
      <div className="p-4 pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Link to={`/community/profile/${post.userId}`}>
              <Avatar
                src={post.userPhotoURL}
                alt={post.userName}
                size="md"
              />
            </Link>
            <div>
              <Link
                to={`/community/profile/${post.userId}`}
                className="font-medium hover:underline"
              >
                {post.userName}
              </Link>
              <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                <span className="flex items-center gap-1">
                  {getPostTypeIcon(post.type)}
                  {getPostTypeLabel(post.type)}
                </span>
                <span>·</span>
                <span>
                  {formatDistanceToNow(post.createdAt, { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>

          {/* Menu */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setShowMenu(!showMenu)}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-1 z-50 min-w-[150px] bg-[var(--card)] rounded-lg shadow-lg border border-[var(--border)] overflow-hidden">
                  {isOwner && (
                    <button
                      onClick={handleDelete}
                      className="w-full px-4 py-2 text-left text-sm text-[var(--destructive)] hover:bg-[var(--secondary)] flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  )}
                  <button
                    onClick={() => setShowMenu(false)}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Location and Weather */}
        <div className="flex items-center gap-3 mt-2 text-sm text-[var(--muted-foreground)]">
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {post.location?.name}
            {post.location?.country && `, ${post.location.country}`}
          </span>
          {post.distance !== undefined && (
            <span className="text-xs">
              {formatDistance(post.distance)}
            </span>
          )}
          {post.weatherSnapshot && (
            <WeatherBadgeCompact weather={post.weatherSnapshot} unit={unit} />
          )}
        </div>
      </div>

      {/* Image */}
      {post.imageURL && (
        <div className="relative aspect-video bg-[var(--secondary)]">
          {!imageLoaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <img
            src={post.imageURL}
            alt="Weather photo"
            className={cn(
              'w-full h-full object-cover transition-opacity duration-300',
              imageLoaded ? 'opacity-100' : 'opacity-0'
            )}
            onLoad={() => setImageLoaded(true)}
          />
        </div>
      )}

      {/* Content */}
      {post.content && (
        <div className="px-4 py-3">
          <p className="text-[var(--foreground)] whitespace-pre-wrap">
            {post.content}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between">
        <ReactionBar
          reactions={post.reactions}
          userReaction={userReaction}
          onReact={(reaction) => onReact(post.id, reaction)}
          disabled={!currentUserId}
        />

        <button
          onClick={() => onCommentClick(post.id)}
          className="flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          {post.commentCount > 0 && <span>{post.commentCount}</span>}
        </button>
      </div>
    </Card>
  );
};

// Compact version for lists
const PostCardCompact = ({
  post,
  onClick,
  className
}) => {
  return (
    <button
      onClick={() => onClick(post.id)}
      className={cn(
        'w-full p-3 text-left bg-[var(--card)] rounded-lg border border-[var(--border)]',
        'hover:bg-[var(--secondary)]/50 transition-colors',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <Avatar src={post.userPhotoURL} alt={post.userName} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{post.userName}</p>
          {post.content && (
            <p className="text-sm text-[var(--muted-foreground)] truncate">
              {post.content}
            </p>
          )}
        </div>
        {post.imageURL && (
          <div className="w-12 h-12 rounded overflow-hidden flex-shrink-0">
            <img
              src={post.imageURL}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </button>
  );
};

export { PostCard, PostCardCompact };
