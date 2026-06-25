'use client';

import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

export function useConfetti(trigger: boolean) {
  const fired = useRef(false);

  useEffect(() => {
    if (trigger && !fired.current) {
      fired.current = true;
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.7 },
        colors: ['#24AAE1', '#34d399', '#fbbf24', '#a78bfa', '#f87171'],
      });
    }
    if (!trigger) fired.current = false;
  }, [trigger]);
}
