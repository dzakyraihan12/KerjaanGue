'use client';

import { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Pencil, Trash2 } from 'lucide-react';
import { haptic } from '@/lib/haptics';

interface SwipeableItemProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete: () => void;
  disabled?: boolean;
}

const SWIPE_THRESHOLD = 60;
const ACTION_WIDTH = 120;

export function SwipeableItem({ children, onEdit, onDelete, disabled }: SwipeableItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);

  const actionsOpacity = useTransform(x, [-ACTION_WIDTH, -30, 0], [1, 0.5, 0]);
  const actionsScale = useTransform(x, [-ACTION_WIDTH, -30, 0], [1, 0.85, 0.7]);

  if (disabled) return <>{children}</>;

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset < -SWIPE_THRESHOLD || velocity < -400) {
      haptic('light');
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleAction = (action: () => void) => {
    haptic('medium');
    setIsOpen(false);
    setTimeout(action, 150);
  };

  return (
    <div ref={containerRef} className="relative overflow-hidden rounded-2xl">
      {/* Action buttons behind */}
      <motion.div
        className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-2"
        style={{ opacity: actionsOpacity, scale: actionsScale }}
      >
        {onEdit && (
          <button
            onClick={() => handleAction(onEdit)}
            className="flex flex-col items-center justify-center h-11 w-11 rounded-xl text-white shadow-md"
            style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span className="text-[7px] font-bold mt-0.5">Edit</span>
          </button>
        )}
        <button
          onClick={() => handleAction(onDelete)}
          className="flex flex-col items-center justify-center h-11 w-11 rounded-xl text-white shadow-md"
          style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="text-[7px] font-bold mt-0.5">Hapus</span>
        </button>
      </motion.div>

      {/* Swipeable content */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -ACTION_WIDTH, right: 0 }}
        dragElastic={{ left: 0.1, right: 0.5 }}
        onDragEnd={handleDragEnd}
        animate={{ x: isOpen ? -ACTION_WIDTH : 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{ x }}
        className="relative z-10 touch-pan-y"
        onClick={() => { if (isOpen) setIsOpen(false); }}
      >
        {children}
      </motion.div>
    </div>
  );
}
