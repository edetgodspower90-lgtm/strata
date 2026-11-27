'use client';

import React, { useEffect, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useBlip } from '@/context/BlipContext';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const WORDMARK_LETTERS = ['B', 'L', 'I', 'P'] as const;

export function IntroScreen() {
  const { showIntro, dismissIntro, settings } = useBlip();
  const uid = useId();

  useEffect(() => {
    if (!showIntro) return;
    const delay = settings.reducedMotion ? 850 : 2650;
    const timer = setTimeout(() => {
      dismissIntro();
    }, delay);
    return () => clearTimeout(timer);
  }, [showIntro, dismissIntro, settings.reducedMotion]);

  return (
    <AnimatePresence>
      {showIntro ? (
        <motion.div
          key="blip-intro"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: settings.reducedMotion ? 1 : 1.03,
            filter: settings.reducedMotion ? 'blur(0px)' : 'blur(8px)',
          }}
          transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06060a] text-white px-6 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="BLIP Introduction"
        >
          {/* Ambient radial purple & ice-blue illumination */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.12 }}
            transition={{ duration: 1.25, ease: EASE_OUT_EXPO }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(52% 44% at 50% 45%, rgba(124, 58, 237, 0.28) 0%, rgba(56, 189, 248, 0.08) 42%, rgba(6, 6, 10, 0) 76%)',
            }}
          />

          {/* Concentric Orbital SVG Stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <svg
              width="460"
              height="460"
              viewBox="0 0 460 460"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[320px] h-[320px] sm:w-[460px] sm:h-[460px]"
            >
              <defs>
                <linearGradient
                  id={`${uid}-orbit`}
                  x1="40"
                  y1="40"
                  x2="420"
                  y2="420"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.48" />
                  <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.48" />
                </linearGradient>
              </defs>

              {/* Outer dashed orbital reticle */}
              <motion.circle
                cx="230"
                cy="230"
                r="196"
                stroke={`url(#${uid}-orbit)`}
                strokeWidth="1"
                strokeDasharray="4 12"
                initial={{ opacity: 0, rotate: -32, scale: 0.88 }}
                animate={{ opacity: 0.65, rotate: 0, scale: 1 }}
                transition={{ duration: 1.65, ease: EASE_OUT_EXPO }}
                style={{ transformOrigin: '230px 230px' }}
              />

              {/* Mid architectural aperture trace */}
              <motion.circle
                cx="230"
                cy="230"
                r="152"
                stroke={`url(#${uid}-orbit)`}
                strokeWidth="1.25"
                initial={{ pathLength: 0, opacity: 0, rotate: 60 }}
                animate={{ pathLength: 0.78, opacity: 0.85, rotate: 0 }}
                transition={{ duration: 1.4, ease: EASE_OUT_EXPO }}
                style={{ transformOrigin: '230px 230px' }}
              />

              {/* Inner subtle harmonic circle */}
              <motion.circle
                cx="230"
                cy="230"
                r="108"
                stroke="rgba(167, 139, 250, 0.16)"
                strokeWidth="1"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: 0.15, duration: 1.1, ease: EASE_OUT_EXPO }}
              />

              {/* Cardinal alignment crosshairs */}
              <motion.path
                d="M230 16V40M230 420V444M16 230H40M420 230H444"
                stroke="rgba(167, 139, 250, 0.28)"
                strokeWidth="1.25"
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.8 }}
              />
            </svg>
          </div>

          {/* Centerpiece Animated BLIP Logo + Wordmark */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-md">
            <div className="flex items-center gap-4 sm:gap-5">
              {/* Hero BLIP SVG Emblem */}
              <motion.div
                initial={{ opacity: 0, scale: 0.82 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0"
              >
                <svg
                  viewBox="0 0 64 64"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={`${uid}-logo-stroke`}
                      x1="8"
                      y1="6"
                      x2="58"
                      y2="58"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#DDD6FE" />
                      <stop offset="48%" stopColor="#7C3AED" />
                      <stop offset="100%" stopColor="#38BDF8" />
                    </linearGradient>
                    <linearGradient
                      id={`${uid}-logo-bg`}
                      x1="0"
                      y1="0"
                      x2="64"
                      y2="64"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#1B192E" />
                      <stop offset="100%" stopColor="#090910" />
                    </linearGradient>
                    <linearGradient
                      id={`${uid}-sheen`}
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                      <stop offset="50%" stopColor="#C4B5FD" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient
                      id={`${uid}-node-glow`}
                      cx="50%"
                      cy="50%"
                      r="50%"
                    >
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.75" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                    </radialGradient>
                    <clipPath id={`${uid}-housing-clip`}>
                      <rect x="2" y="2" width="60" height="60" rx="16" />
                    </clipPath>
                  </defs>

                  {/* Obsidian squircle housing */}
                  <rect
                    x="2"
                    y="2"
                    width="60"
                    height="60"
                    rx="16"
                    fill={`url(#${uid}-logo-bg)`}
                  />

                  {/* Specular light sweep across housing */}
                  <g clipPath={`url(#${uid}-housing-clip)`}>
                    <motion.rect
                      x="-50"
                      y="-20"
                      width="48"
                      height="110"
                      fill={`url(#${uid}-sheen)`}
                      initial={{ x: -56, rotate: 24 }}
                      animate={{ x: 84, rotate: 24 }}
                      transition={{
                        delay: 0.75,
                        duration: 1.05,
                        ease: EASE_OUT_EXPO,
                      }}
                    />
                  </g>

                  {/* Precision perimeter trace */}
                  <motion.rect
                    x="2"
                    y="2"
                    width="60"
                    height="60"
                    rx="16"
                    stroke={`url(#${uid}-logo-stroke)`}
                    strokeOpacity="0.65"
                    strokeWidth="1.6"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.95, ease: EASE_OUT_EXPO }}
                  />

                  {/* Interior architectural crosshair */}
                  <motion.line
                    x1="13"
                    y1="33.5"
                    x2="51"
                    y2="33.5"
                    stroke="rgba(167, 139, 250, 0.16)"
                    strokeWidth="0.75"
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    transition={{ delay: 0.2, duration: 0.55, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: '32px 33.5px' }}
                  />

                  {/* Primary chamfered B orbital aperture */}
                  <motion.path
                    d="M21 15H35.5C41.8513 15 47 19.701 47 25.5C47 28.56 45.57 31.31 43.29 33.22C46.46 35.12 48.5 38.49 48.5 42.33C48.5 48.22 43.41 53 37.14 53H21V15Z"
                    stroke={`url(#${uid}-logo-stroke)`}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.2 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: 0.16, duration: 1.0, ease: EASE_OUT_EXPO }}
                  />

                  {/* Inner horizon bar */}
                  <motion.path
                    d="M21 33.5H36"
                    stroke={`url(#${uid}-logo-stroke)`}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: 0.52, duration: 0.5, ease: EASE_OUT_EXPO }}
                  />

                  {/* Signal node ripple & ambient halo */}
                  <motion.circle
                    cx="37"
                    cy="24.5"
                    r="9"
                    stroke="#38BDF8"
                    strokeWidth="1"
                    initial={{ opacity: 0, scale: 0.3 }}
                    animate={{ opacity: [0, 0.65, 0], scale: [0.3, 1.45, 1.7] }}
                    transition={{ delay: 0.72, duration: 0.95, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: '37px 24.5px' }}
                  />
                  <motion.circle
                    cx="37"
                    cy="24.5"
                    r="8"
                    fill={`url(#${uid}-node-glow)`}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 0.6, scale: 1 }}
                    transition={{ delay: 0.68, duration: 0.65, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: '37px 24.5px' }}
                  />

                  {/* Signal node core */}
                  <motion.circle
                    cx="37"
                    cy="24.5"
                    r="2.9"
                    fill="#38BDF8"
                    initial={{ opacity: 0, scale: 0.2 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.66, duration: 0.45, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: '37px 24.5px' }}
                  />
                </svg>
              </motion.div>

              {/* Staggered Letter Wordmark Reveal */}
              <div
                className="flex items-center font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] text-white select-none"
                aria-label="BLIP"
              >
                {WORDMARK_LETTERS.map((letter, idx) => (
                  <motion.span
                    key={letter}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.38 + idx * 0.065,
                      duration: 0.55,
                      ease: EASE_OUT_EXPO,
                    }}
                    className="inline-block"
                  >
                    {letter}
                  </motion.span>
                ))}
              </div>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.72, duration: 0.6, ease: EASE_OUT_EXPO }}
              className="mt-5 text-base sm:text-lg font-medium tracking-wide text-slate-300"
            >
              Beyond Social Media.
            </motion.p>

            {/* GPU-composited progress indicator */}
            <div className="mt-6 h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: settings.reducedMotion ? 0.7 : 2.35,
                  ease: 'linear',
                }}
                style={{ transformOrigin: 'left center' }}
                className="h-full w-full bg-gradient-to-r from-violet-500 via-purple-400 to-sky-400"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.92, duration: 0.45, ease: EASE_OUT_EXPO }}
              className="mt-7"
            >
              <button
                type="button"
                onClick={dismissIntro}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 whitespace-nowrap"
              >
                <span>Enter BLIP</span>
                <ArrowRight
                  className="h-4 w-4 text-violet-300"
                  aria-hidden="true"
                />
              </button>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
