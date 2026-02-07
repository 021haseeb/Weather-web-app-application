import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import { REACTIONS } from '../../services/socialService';

const ReactionBar = ({
  reactions = {},
  userReaction,
  onReact,
  disabled = false,
  showCounts = true,
  size = 'md',
  className
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const reactionsList = Object.values(REACTIONS);

  const sizeClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl'
  };

  const buttonSizeClasses = {
    sm: 'p-1',
    md: 'p-1.5',
    lg: 'p-2'
  };

  const totalReactions = Object.values(reactions).reduce((sum, count) => sum + count, 0);

  const handleReact = (reaction) => {
    if (disabled) return;
    onReact(reaction);
    setIsExpanded(false);
  };

  // Show only reactions with counts or the user's reaction
  const activeReactions = reactionsList.filter(
    (r) => (reactions[r] && reactions[r] > 0) || r === userReaction
  );

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {/* Reaction picker trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          disabled={disabled}
          className={cn(
            'flex items-center gap-1 rounded-full transition-colors',
            'hover:bg-[var(--secondary)]',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            buttonSizeClasses[size]
          )}
          title={disabled ? 'Sign in to react' : 'Add reaction'}
        >
          {userReaction ? (
            <span className={sizeClasses[size]}>{userReaction}</span>
          ) : (
            <span className={cn('opacity-60', sizeClasses[size])}>
              {REACTIONS.NICE}
            </span>
          )}
          {showCounts && totalReactions > 0 && (
            <span className="text-sm text-[var(--muted-foreground)]">
              {totalReactions}
            </span>
          )}
        </button>

        {/* Reaction picker popup */}
        {isExpanded && !disabled && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsExpanded(false)}
            />

            {/* Picker */}
            <div className="absolute bottom-full left-0 mb-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center gap-1 p-2 bg-[var(--card)] rounded-full shadow-lg border border-[var(--border)]">
                {reactionsList.map((reaction) => (
                  <button
                    key={reaction}
                    type="button"
                    onClick={() => handleReact(reaction)}
                    className={cn(
                      'p-1.5 rounded-full transition-transform hover:scale-125',
                      userReaction === reaction && 'bg-[var(--secondary)] ring-2 ring-[var(--primary)]'
                    )}
                    title={getReactionLabel(reaction)}
                  >
                    <span className="text-xl">{reaction}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Active reactions with counts */}
      {showCounts && activeReactions.length > 0 && (
        <div className="flex items-center gap-1 ml-1">
          {activeReactions.slice(0, 3).map((reaction) => (
            <button
              key={reaction}
              type="button"
              onClick={() => handleReact(reaction)}
              disabled={disabled}
              className={cn(
                'flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-sm',
                'transition-colors',
                userReaction === reaction
                  ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                  : 'bg-[var(--secondary)] hover:bg-[var(--secondary)]/80',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              <span>{reaction}</span>
              {reactions[reaction] > 0 && (
                <span className="text-xs">{reactions[reaction]}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const getReactionLabel = (reaction) => {
  const labels = {
    [REACTIONS.SUN_LOVE]: 'Love the sun!',
    [REACTIONS.RAIN_SAD]: 'Rain is sad',
    [REACTIONS.COLD]: 'So cold!',
    [REACTIONS.RAINBOW]: 'Beautiful!',
    [REACTIONS.STORM]: 'Scary storm!',
    [REACTIONS.NICE]: 'Nice weather!'
  };
  return labels[reaction] || 'React';
};

// Compact version for lists
const ReactionBarCompact = ({
  reactions = {},
  userReaction,
  onReact,
  disabled = false,
  className
}) => {
  const totalReactions = Object.values(reactions).reduce((sum, count) => sum + count, 0);

  // Get top 2 reactions
  const topReactions = Object.entries(reactions)
    .filter(([_, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);

  return (
    <button
      type="button"
      onClick={() => !disabled && onReact(userReaction || REACTIONS.NICE)}
      disabled={disabled}
      className={cn(
        'flex items-center gap-1 text-sm text-[var(--muted-foreground)]',
        'hover:text-[var(--foreground)] transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      {topReactions.length > 0 ? (
        topReactions.map(([reaction]) => (
          <span key={reaction}>{reaction}</span>
        ))
      ) : (
        <span className="opacity-60">{REACTIONS.NICE}</span>
      )}
      {totalReactions > 0 && <span>{totalReactions}</span>}
    </button>
  );
};

export { ReactionBar, ReactionBarCompact };
