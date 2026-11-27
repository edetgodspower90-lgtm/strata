'use client';

import React, { useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResilientImageProps {
  src: string | StaticImageData | null | undefined;
  alt: string;
  className?: string;
  containerClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  fallbackLabel?: string;
}

export function ResilientImage(props: ResilientImageProps) {
  const srcKey =
    typeof props.src === 'string'
      ? props.src
      : props.src && 'src' in props.src
        ? props.src.src
        : 'empty';

  return <ResilientImageInner key={srcKey} {...props} />;
}

function ResilientImageInner({
  src,
  alt,
  className,
  containerClassName,
  fill = false,
  width,
  height,
  priority = false,
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-violet-950/70 via-[#12121d] to-slate-950 text-slate-400',
          containerClassName,
          className
        )}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5 text-violet-400/70" aria-hidden="true" />
        {fallbackLabel ? (
          <span className="mt-1.5 text-xs font-medium text-slate-300 px-3 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  // Data URLs or Blob URLs from user uploads render directly in standard <img> with referrerPolicy
  if (typeof src === 'string' && (src.startsWith('data:') || src.startsWith('blob:'))) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          fill ? 'absolute inset-0 h-full w-full object-cover' : 'object-cover',
          className
        )}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('object-cover', className)}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width ?? 800}
      height={height ?? 450}
      priority={priority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
