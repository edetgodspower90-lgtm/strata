'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { ResilientImage } from './ResilientImage';

interface UserAvatarProps {
  src: string | null | undefined;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 sm:h-28 sm:w-28 text-2xl',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'B';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  src,
  name,
  size = 'md',
  className,
}: UserAvatarProps) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-white/10 bg-gradient-to-br from-violet-600/25 via-indigo-950/70 to-slate-900 flex items-center justify-center font-display font-semibold text-violet-100 select-none',
        SIZE_CLASSES[size],
        className
      )}
    >
      {src ? (
        <ResilientImage
          src={src}
          alt={`${name} avatar`}
          fill
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}
