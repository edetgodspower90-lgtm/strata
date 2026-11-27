'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface BlipLogoProps {
  variant?: 'full' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, text: 'text-lg', gap: 'gap-2.5' },
  md: { icon: 36, text: 'text-xl', gap: 'gap-3' },
  lg: { icon: 46, text: 'text-2xl', gap: 'gap-3.5' },
  xl: { icon: 76, text: 'text-4xl sm:text-5xl', gap: 'gap-4' },
};

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function BlipLogo({
  variant = 'full',
  size = 'md',
  animated = false,
  showTagline = false,
  className,
}: BlipLogoProps) {
  const { icon, text, gap } = SIZE_MAP[size];
  const gradId = React.useId();

  return (
    <div
      className={cn(
        'inline-flex items-center select-none shrink-0',
        gap,
        className
      )}
    >
      <motion.div
        initial={animated ? { opacity: 0, scale: 0.86 } : false}
        animate={animated ? { opacity: 1, scale: 1 } : undefined}
        transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
        className="relative flex items-center justify-center shrink-0"
        style={{ width: icon, height: icon }}
      >
        <svg
          width={icon}
          height={icon}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`${gradId}-primary`}
              x1="6"
              y1="4"
              x2="60"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F0ABFC" />
              <stop offset="42%" stopColor="#8B5CF6" />
              <stop offset="76%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient
              id={`${gradId}-surface`}
              x1="0"
              y1="0"
              x2="64"
              y2="64"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#261745" />
              <stop offset="55%" stopColor="#141328" />
              <stop offset="100%" stopColor="#0B1326" />
            </linearGradient>
            <radialGradient
              id={`${gradId}-nodeGlow`}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Luminous dark prism app-icon base */}
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill={`url(#${gradId}-surface)`}
          />

          {/* Animated precision perimeter stroke */}
          <motion.rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            stroke={`url(#${gradId}-primary)`}
            strokeOpacity={animated ? 0.75 : 0.45}
            strokeWidth="1.6"
            initial={animated ? { pathLength: 0, opacity: 0 } : false}
            animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
            transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
          />

          {/* Subtle interior architectural grid crosshair */}
          <motion.line
            x1="14"
            y1="33.5"
            x2="50"
            y2="33.5"
            stroke="rgba(196, 181, 253, 0.2)"
            strokeWidth="0.75"
            initial={animated ? { opacity: 0 } : false}
            animate={animated ? { opacity: 1 } : undefined}
            transition={{ delay: 0.15, duration: 0.5 }}
          />

          {/* Outer chamfered orbital aperture forming futuristic B-spine */}
          <motion.path
            d="M21 15H35.5C41.8513 15 47 19.701 47 25.5C47 28.56 45.57 31.31 43.29 33.22C46.46 35.12 48.5 38.49 48.5 42.33C48.5 48.22 43.41 53 37.14 53H21V15Z"
            stroke={`url(#${gradId}-primary)`}
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={animated ? { pathLength: 0, opacity: 0.25 } : false}
            animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
            transition={{ delay: 0.12, duration: 0.95, ease: EASE_OUT_EXPO }}
          />

          {/* Inner horizontal horizon bar */}
          <motion.path
            d="M21 33.5H36"
            stroke={`url(#${gradId}-primary)`}
            strokeWidth="4"
            strokeLinecap="round"
            initial={animated ? { pathLength: 0, opacity: 0 } : false}
            animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
            transition={{ delay: 0.42, duration: 0.5, ease: EASE_OUT_EXPO }}
          />

          {/* Signal node ambient halo */}
          {animated ? (
            <motion.circle
              cx="37"
              cy="24.5"
              r="7.5"
              fill={`url(#${gradId}-nodeGlow)`}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0.95, 0.55], scale: [0.4, 1.25, 1] }}
              transition={{ delay: 0.58, duration: 0.75, ease: EASE_OUT_EXPO }}
            />
          ) : null}

          {/* Signal node core */}
          <motion.circle
            cx="37"
            cy="24.5"
            r="3"
            fill="#38BDF8"
            initial={animated ? { opacity: 0, scale: 0.3 } : false}
            animate={animated ? { opacity: 1, scale: 1 } : undefined}
            transition={{ delay: 0.56, duration: 0.45, ease: EASE_OUT_EXPO }}
          />
        </svg>
      </motion.div>

      {variant === 'full' ? (
        <div className="flex flex-col leading-none">
          <motion.span
            initial={animated ? { opacity: 0, x: -6 } : false}
            animate={animated ? { opacity: 1, x: 0 } : undefined}
            transition={{ delay: 0.34, duration: 0.6, ease: EASE_OUT_EXPO }}
            className={cn(
              'font-display font-bold tracking-[0.16em] bg-gradient-to-r from-slate-950 via-violet-700 to-sky-600 dark:from-white dark:via-violet-200 dark:to-sky-300 bg-clip-text text-transparent whitespace-nowrap',
              text
            )}
          >
            BLIP
          </motion.span>
          {showTagline ? (
            <span className="mt-1 text-[10px] font-medium tracking-wider text-slate-500 dark:text-violet-200/70 whitespace-nowrap">
              Connect · Share · Belong
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
