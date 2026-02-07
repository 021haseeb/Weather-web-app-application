import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Send, Trash2, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const CommentSection = ({
  postId,
  comments,
  onAddComment,
  onDeleteComment,
  onLoadComments,
  currentUserId,
  loading = false,
  className
}) => {
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (postId && onLoadComments) {
      onLoadComments(postId);
    }
  }, [postId, onLoadComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);
    try {
      await onAddComment(postId, newComment.trim());
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (window.confirm('Delete this comment?')) {
      try {
        await onDeleteComment(commentId, postId);
      } catch (error) {
        console.error('Error deleting comment:', error);
      }
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Comment input */}
      {currentUserId && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <Input
            type="text"
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            maxLength={300}
            disabled={submitting}
            className="flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!newComment.trim() || submitting}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      )}

      {/* Comments list */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-center text-sm text-[var(--muted-foreground)] py-4">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              isOwner={currentUserId === comment.userId}
              onDelete={() => handleDelete(comment.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};

const CommentItem = ({ comment, isOwner, onDelete }) => {
  return (
    <div className="flex gap-3 group">
      <Avatar
        src={comment.userPhotoURL}
        alt={comment.userName}
        size="sm"
      />
      <div className="flex-1 min-w-0">
        <div className="bg-[var(--secondary)] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-sm">{comment.userName}</span>
            <span className="text-xs text-[var(--muted-foreground)]">
              {formatDistanceToNow(comment.createdAt, { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm mt-1 break-words">{comment.content}</p>
        </div>
        {isOwner && (
          <button
            onClick={onDelete}
            className="mt-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--destructive)] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
          >
            <Trash2 className="h-3 w-3" />
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

export { CommentSection };
