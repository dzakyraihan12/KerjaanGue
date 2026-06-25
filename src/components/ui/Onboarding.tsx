'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Rocket, SwatchBook, Zap, PartyPopper } from 'lucide-react';

const STEPS = [
  { icon: <Rocket className="h-6 w-6" />, title: 'Selamat datang! 🎉', desc: 'KerjaanGue bantu kamu catat pekerjaan per triwulan dan kelola to-do list.' },
  { icon: <SwatchBook className="h-6 w-6" />, title: 'Triwulan', desc: 'Catat pekerjaan yang sudah kamu selesaikan. Dikelompokkan per Q1-Q4.' },
  { icon: <Zap className="h-6 w-6" />, title: 'To Do', desc: 'Buat daftar tugas dengan prioritas & deadline. Swipe kiri untuk hapus!' },
  { icon: <PartyPopper className="h-6 w-6" />, title: 'Siap Produktif!', desc: 'Shortcut: Ctrl+N (tambah baru), Escape (tutup). Selamat bekerja! 💪' },
];

interface OnboardingProps {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div
        key={step}
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative z-10 w-full max-w-[320px] bg-surface rounded-[24px] p-6 shadow-float border border-border/20 text-center"
      >
        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto text-primary">
          {current.icon}
        </div>
        <h3 className="text-[15px] font-bold mt-4">{current.title}</h3>
        <p className="text-[12px] text-muted-foreground/60 mt-2 leading-relaxed">{current.desc}</p>

        {/* Dots */}
        <div className="flex justify-center gap-1.5 mt-5">
          {STEPS.map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-4 bg-primary' : 'w-1.5 bg-border'}`} />
          ))}
        </div>

        <button
          onClick={() => isLast ? onComplete() : setStep(s => s + 1)}
          className="mt-5 w-full h-11 rounded-full btn-gradient text-white text-[12px] font-bold shadow-md active:scale-95 flex items-center justify-center gap-1.5"
        >
          {isLast ? 'Mulai Sekarang!' : 'Lanjut'}
          {!isLast && <ChevronRight className="h-4 w-4" />}
        </button>
      </motion.div>
    </div>
  );
}
