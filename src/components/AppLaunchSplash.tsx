import React, { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface AppLaunchSplashProps {
  onComplete: () => void;
}

export const AppLaunchSplash: React.FC<AppLaunchSplashProps> = ({ onComplete }) => {
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const timer = window.setTimeout(
      () => {
        onCompleteRef.current();
      },
      prefersReduced ? 350 : 1950
    );

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <motion.div
      data-keep-dark="true"
      role="status"
      aria-label="Opening Milaap"
      onClick={onComplete}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.08,
        transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
      }}
      className="fixed inset-0 z-[100] flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden bg-[#06060C] px-6"
    >
      {/* Dynamic Liquid Glass Ambient Orbs */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.75, 1.12, 1], opacity: [0, 0.9, 0.75] }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute -top-20 left-1/2 h-[380px] w-[380px] -translate-x-1/2 rounded-full bg-[#FF2D55]/25 blur-[120px]"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.7, 1.15, 1], opacity: [0, 0.85, 0.65] }}
        transition={{ duration: 1.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute bottom-10 left-1/3 h-[320px] w-[320px] -translate-x-1/2 rounded-full bg-[#7C3AED]/25 blur-[120px]"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.7, 1.1, 1], opacity: [0, 0.75, 0.55] }}
        transition={{ duration: 1.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute bottom-16 right-1/4 h-[260px] w-[260px] rounded-full bg-[#0EA5E9]/20 blur-[110px]"
      />

      {/* Expanding Concentric iOS Liquid Pulse Rings */}
      <div className="relative flex items-center justify-center">
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.55, opacity: 0.75 }}
          animate={{ scale: 2.35, opacity: 0 }}
          transition={{ duration: 1.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute h-28 w-28 rounded-[36px] border border-[#FF2D55]/45"
        />
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.6, opacity: 0.55 }}
          animate={{ scale: 2.85, opacity: 0 }}
          transition={{ duration: 1.6, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute h-28 w-28 rounded-[40px] border border-white/20"
        />

        {/* iOS Liquid Glass Squircle App Icon */}
        <motion.div
          initial={{ opacity: 0, scale: 0.45, rotate: -10, y: 18 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[30px] border border-white/30 bg-gradient-to-br from-[#FF2D55] via-[#E11D48] to-[#7C3AED] shadow-[0_28px_60px_-14px_rgba(255,45,85,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.55)]"
        >
          {/* Specular Liquid Sheen */}
          <div
            aria-hidden="true"
            className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />

          {/* Top Gloss Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-1.5 h-8 rounded-t-[24px] bg-gradient-to-b from-white/30 to-transparent"
          />

          {/* Animated Milaap Emblem + Live Voice Wave */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            <motion.span
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.16, type: 'spring', stiffness: 380, damping: 20 }}
              className="font-display text-[42px] font-extrabold leading-none tracking-[-0.04em] text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.35)]"
            >
              M
            </motion.span>
            <div className="mt-1 flex items-end gap-1">
              {[0, 1, 2].map((bar) => (
                <motion.span
                  key={bar}
                  initial={{ scaleY: 0.4, opacity: 0.5 }}
                  animate={{ scaleY: [0.45, 1.25, 0.55], opacity: [0.6, 1, 0.7] }}
                  transition={{
                    duration: 0.85,
                    delay: 0.25 + bar * 0.12,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="h-2.5 w-1 origin-bottom rounded-full bg-white/95"
                />
              ))}
            </div>
          </div>

          <motion.span
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 400, damping: 20 }}
            className="absolute right-2.5 top-2.5 text-white/90"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </motion.span>
        </motion.div>
      </div>

      {/* Brand Wordmark & Subtitle */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.24, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="mt-6 text-center"
      >
        <motion.h1
          initial={{ letterSpacing: '0.16em' }}
          animate={{ letterSpacing: '-0.035em' }}
          transition={{ delay: 0.24, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[38px] font-bold leading-none text-white"
        >
          Milaap
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.35 }}
          className="mt-2.5 text-xs font-medium tracking-wide text-white/70"
        >
          Live Voices · Private Chats · HD Video
        </motion.p>
      </motion.div>

      {/* Smooth Liquid Loading Progress Pill */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.3 }}
        className="mt-8 h-1.5 w-36 overflow-hidden rounded-full bg-white/12 p-0.5 backdrop-blur-md"
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.45, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF2D55] via-amber-400 to-sky-400"
        />
      </motion.div>
    </motion.div>
  );
};
