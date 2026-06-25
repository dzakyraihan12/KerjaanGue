'use client';

import { motion } from 'framer-motion';
import { Trophy, X } from 'lucide-react';

interface WeeklyRecapProps {
  count: number;
  onDismiss: () => void;
}

export function WeeklyRecap({ count, onDismiss }: WeeklyRecapProps) {
  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center px-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onDismiss} />
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="relative z-10 w-full max-w-[300px] bg-surface rounded-[24px] p-6 shadow-float border border-border/20 text-center"
      >
        <button onClick={onDismiss} className="absolute top-4 right-4 h-7 w-7 rounded-full bg-surface-secondary flex items-center justify-center active:scale-90">
          <X className="h-3.5 w-3.5 text-muted-foreground/50" />
        </button>
        <div className="h-16 w-16 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto">
          <Trophy className="h-7 w-7 text-amber-500" />
        </div>
        <h3 className="text-[15px] font-bold mt-4">Recap Minggu Lalu 🏆</h3>
        <p className="text-[28px] font-extrabold text-primary mt-2">{count}</p>
        <p className="text-[11px] text-muted-foreground/50 mt-1">hal selesai minggu lalu</p>
        <p className="text-[11px] text-muted-foreground/40 mt-3">
          {count > 5 ? 'Produktif banget! Keep it up! 🔥' : count > 0 ? 'Good job! Tetap semangat! 💪' : 'Yuk mulai minggu ini lebih produktif! ✨'}
        </p>
        <button onClick={onDismiss} className="mt-5 w-full h-10 rounded-full bg-primary/10 text-primary text-[11px] font-bold active:scale-95">
          Oke, lanjut kerja!
        </button>
      </motion.div>
    </div>
  );
}
