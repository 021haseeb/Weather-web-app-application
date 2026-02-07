import React from 'react';
import { User } from 'lucide-react';
import { cn } from '../../lib/utils';

const Avatar = React.forwardRef(({ className, src, alt, fallback, size = 'md', ...props }, ref) => {
  const [imageError, setImageError] = React.useState(false);

  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
    xl: 'h-8 w-8'
  };

  return (
    <div
      ref={ref}
      className={cn(
        'relative flex shrink-0 overflow-hidden rounded-full bg-[var(--secondary)]',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {src && !imageError ? (
        <img
          src={src}
          alt={alt || 'Avatar'}
          className="aspect-square h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : fallback ? (
        <span className="flex h-full w-full items-center justify-center text-sm font-medium text-[var(--muted-foreground)]">
          {fallback}
        </span>
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          <User className={cn('text-[var(--muted-foreground)]', iconSizes[size])} />
        </span>
      )}
    </div>
  );
});

Avatar.displayName = 'Avatar';

export { Avatar };
