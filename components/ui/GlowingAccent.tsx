'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export type GlowingAccentTone = 'violet' | 'fuchsia' | 'sky' | 'prism';
export type GlowingAccentIntensity = 'subtle' | 'medium' | 'vibrant';

interface GlowingAccentProps {
  tone?: GlowingAccentTone;
  intensity?: GlowingAccentIntensity;
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}

const TONE_GRADIENTS: Record<GlowingAccentTone, string> = {
  violet: 'from-[#7C3AED] via-[#8B5CF6] to-[#6366F1]',
  fuchsia: 'from-[#C026D3] via-[#8B5CF6] to-[#7C3AED]',
  sky: 'from-[#0EA5E9] via-[#6366F1] to-[#8B5CF6]',
  prism: 'from-[#D946EF] via-[#8B5CF6] to-[#38BDF8]',
};

const INTENSITY_CONFIG: Record<
  GlowingAccentIntensity,
  { min: number; max: number; rimMin: number; rimMax: number; blur: string }
> = {
  subtle: { min: 0.28, max: 0.52, rimMin: 0.2, rimMax: 0.42, blur: 'blur-md' },
  medium: { min: 0.42, max: 0.72, rimMin: 0.3, rimMax: 0.6, blur: 'blur-lg' },
  vibrant: { min: 0.55, max: 0.88, rimMin: 0.4, rimMax: 0.75, blur: 'blur-xl' },
};

export function GlowingAccent({
  tone = 'violet',
  intensity = 'subtle',
  active = true,
  className,
  children,
}: GlowingAccentProps) {
  const prefersReducedMotion = useReducedMotion();
  const { min, max, rimMin, rimMax, blur } = INTENSITY_CONFIG[intensity];

  return (
    <div className={cn('relative group/glow', className)}>
      {active ? (
        <>
          {/* Outer electric-violet ambient pulse */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: min, scale: 0.98 }}
            animate={
              prefersReducedMotion
                ? { opacity: min, scale: 1 }
                : {
                    opacity: [min, max, min],
                    scale: [0.98, 1.03, 0.98],
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.2 }
                : {
                    duration: 2.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className={cn(
              'pointer-events-none absolute -inset-1 rounded-[inherit] bg-gradient-to-r',
              TONE_GRADIENTS[tone],
              blur
            )}
          />

          {/* Crisp inner luminous rim */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: rimMin }}
            animate={
              prefersReducedMotion
                ? { opacity: rimMin }
                : { opacity: [rimMin, rimMax, rimMin] }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.2 }
                : {
                    duration: 2.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className={cn(
              'pointer-events-none absolute -inset-[1px] rounded-[inherit] bg-gradient-to-r blur-[2px]',
              TONE_GRADIENTS[tone]
            )}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -inset-0.5 rounded-[inherit] bg-gradient-to-r opacity-0 group-hover/glow:opacity-30 transition-opacity duration-200',
            TONE_GRADIENTS[tone],
            blur
          )}
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}
