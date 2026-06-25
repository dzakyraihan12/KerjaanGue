'use client';

import { motion } from 'framer-motion';
import { Rocket } from 'lucide-react';

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0a2540 0%, #0d3553 30%, #135581 60%, #24AAE1 100%)' }}
      exit={{ opacity: 0, scale: 1.1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Animated bg orbs */}
      <motion.div
        className="absolute top-[15%] left-[10%] h-[200px] w-[200px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(36,170,225,0.3) 0%, transparent 70%)' }}
        animate={{ scale: [1, 1.3, 1], x: [0, 20, 0], y: [0, -10, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-[20%] right-[5%] h-[180px] w-[180px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.2) 0%, transparent 70%)' }}
        animate={{ scale: [1, 1.2, 1], x: [0, -15, 0], y: [0, 15, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      />
      <motion.div
        className="absolute top-[40%] right-[20%] h-[120px] w-[120px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.15) 0%, transparent 70%)' }}
        animate={{ scale: [1, 1.4, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />

      {/* Floating particles */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute h-1 w-1 rounded-full bg-white/20"
          style={{ left: `${15 + i * 15}%`, top: `${20 + i * 10}%` }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 2 + i * 0.3, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
        />
      ))}

      {/* Logo */}
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
        className="relative"
      >
        <div className="h-20 w-20 rounded-[28px] bg-gradient-to-br from-white/20 to-white/5 backdrop-blur-xl border border-white/20 flex items-center justify-center shadow-2xl">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          >
            <Rocket className="h-9 w-9 text-white" />
          </motion.div>
        </div>
        {/* Glow */}
        <div className="absolute inset-0 rounded-[28px] bg-sky-400/20 blur-xl -z-10" />
      </motion.div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="text-center mt-8"
      >
        <h1 className="text-[28px] font-extrabold text-white tracking-tight">
          Kerjaan<span className="text-sky-300">Gue</span>
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-[12px] text-white/40 mt-2 font-medium"
        >
          Track kerjaanmu, stay productive ✨
        </motion.p>
      </motion.div>

      {/* Loading bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-10 w-48 h-[3px] rounded-full bg-white/10 overflow-hidden"
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ delay: 0.9, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          onAnimationComplete={onFinish}
        />
      </motion.div>

      {/* Bottom tagline */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-12 text-[10px] text-white/20 font-medium"
      >
        Built for hustlers 🚀
      </motion.p>
    </motion.div>
  );
}
