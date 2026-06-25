'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Briefcase, User, DollarSign, BookOpen, Tag, Flag, Clock, CalendarClock, AlertTriangle, Plus, Check, Repeat } from 'lucide-react';
import { cn, formatDate, formatRelativeDate } from '@/lib/utils';
import { useStore } from '@/store';
import type { WorkLog, Todo, Category, Priority } from '@/types';

const CATEGORY_META: Record<Category, { label: string; icon: React.ReactNode; color: string }> = {
  pekerjaan: { label: 'Pekerjaan', icon: <Briefcase className="h-3.5 w-3.5" />, color: 'text-sky-500 bg-sky-500/10' },
  pribadi: { label: 'Pribadi', icon: <User className="h-3.5 w-3.5" />, color: 'text-emerald-500 bg-emerald-500/10' },
  finansial: { label: 'Finansial', icon: <DollarSign className="h-3.5 w-3.5" />, color: 'text-amber-500 bg-amber-500/10' },
  belajar: { label: 'Belajar', icon: <BookOpen className="h-3.5 w-3.5" />, color: 'text-purple-500 bg-purple-500/10' },
};

const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  high: { label: 'High Priority', color: 'text-red-500 bg-red-500/10' },
  medium: { label: 'Medium Priority', color: 'text-amber-500 bg-amber-500/10' },
  low: { label: 'Low Priority', color: 'text-emerald-500 bg-emerald-500/10' },
};

interface DetailSheetProps {
  open: boolean;
  onClose: () => void;
  item: WorkLog | Todo | null;
  type: 'worklog' | 'todo';
}

export function DetailSheet({ open, onClose, item, type }: DetailSheetProps) {
  const [newSubtask, setNewSubtask] = useState('');
  const { addSubtask, toggleSubtask, deleteSubtask } = useStore();

  if (!item) return null;

  const cat = CATEGORY_META[item.category];
  const isTodo = type === 'todo';
  const todo = isTodo ? (item as Todo) : null;
  const worklog = !isTodo ? (item as WorkLog) : null;
  const isOverdue = todo?.dueDate && !todo.completed && todo.dueDate < new Date().toISOString().slice(0, 10);
  const subtasks = todo?.subtasks || [];
  const subtasksDone = subtasks.filter(s => s.completed).length;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 100 || info.velocity.y > 500) onClose(); }}
            className="relative z-10 w-full max-w-lg max-h-[85dvh] overflow-hidden bg-surface rounded-t-[24px] sm:rounded-[24px] shadow-float border border-border/20"
          >
            <div className="flex justify-center pt-3 sm:hidden cursor-grab active:cursor-grabbing">
              <div className="h-[5px] w-10 rounded-full bg-foreground/15" />
            </div>

            <div className="flex items-start justify-between px-5 pt-4 pb-2">
              <div className="flex-1 pr-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold', cat.color)}>{cat.icon} {cat.label}</span>
                  {todo && <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold', PRIORITY_META[todo.priority].color)}><Flag className="h-3 w-3" /> {PRIORITY_META[todo.priority].label}</span>}
                  {isOverdue && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-red-500 bg-red-500/10"><AlertTriangle className="h-3 w-3" /> Overdue</span>}
                  {todo?.recurring && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-purple-500 bg-purple-500/10"><Repeat className="h-3 w-3" /> {todo.recurring}</span>}
                </div>
                <h2 className={cn('text-[16px] font-bold tracking-tight leading-snug', todo?.completed && 'line-through text-muted-foreground/50')}>{item.title}</h2>
              </div>
              <button onClick={onClose} className="h-8 w-8 rounded-full bg-surface-secondary flex items-center justify-center hover:bg-surface-tertiary active:scale-90 border border-border/20 shrink-0">
                <X className="h-4 w-4 text-muted-foreground/60" />
              </button>
            </div>

            <div className="px-5 pb-8 overflow-y-auto space-y-4" style={{ maxHeight: 'calc(85dvh - 80px)', paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 2rem))' }}>
              {item.description && (
                <div className="bg-surface-secondary rounded-xl p-4 border border-border/20">
                  <p className="text-[12px] text-foreground/70 leading-relaxed whitespace-pre-wrap">{item.description}</p>
                </div>
              )}

              {/* Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {item.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-bold">#{tag}</span>
                  ))}
                </div>
              )}

              {/* Subtasks */}
              {todo && (
                <div className="bg-surface-secondary/50 rounded-xl p-4 border border-border/20">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-bold text-foreground/60">Subtasks</p>
                    {subtasks.length > 0 && <span className="text-[10px] text-muted-foreground/40 font-medium">{subtasksDone}/{subtasks.length}</span>}
                  </div>
                  {subtasks.length > 0 && (
                    <div className="h-1 rounded-full bg-border/30 mb-3 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${subtasks.length ? (subtasksDone / subtasks.length) * 100 : 0}%` }} />
                    </div>
                  )}
                  <div className="space-y-1">
                    {subtasks.map(st => (
                      <div key={st.id} className="flex items-center gap-2 py-1.5 group">
                        <button onClick={() => toggleSubtask(todo.id, st.id)} className={cn('h-4 w-4 rounded border-[1.5px] flex items-center justify-center shrink-0 transition-all', st.completed ? 'bg-emerald-500 border-emerald-500' : 'border-border hover:border-primary/40')}>
                          {st.completed && <Check className="h-2.5 w-2.5 text-white" />}
                        </button>
                        <span className={cn('text-[12px] flex-1', st.completed && 'line-through text-muted-foreground/40')}>{st.title}</span>
                        <button onClick={() => deleteSubtask(todo.id, st.id)} className="text-[14px] text-muted-foreground/20 hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); if (newSubtask.trim()) { addSubtask(todo.id, newSubtask.trim()); setNewSubtask(''); } }} className="flex gap-2 mt-2">
                    <input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} placeholder="Tambah subtask..." className="flex-1 h-8 px-3 rounded-lg bg-surface border border-border/30 text-[11px] placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/50" />
                    <button type="submit" className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary active:scale-95"><Plus className="h-3.5 w-3.5" /></button>
                  </form>
                </div>
              )}

              {/* Meta */}
              <div className="space-y-2.5">
                {worklog && (
                  <>
                    <MetaRow icon={<Calendar className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Tanggal Selesai" value={formatDate(worklog.completedAt)} />
                    <MetaRow icon={<Tag className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Triwulan" value={worklog.quarter} />
                  </>
                )}
                {todo && (
                  <>
                    {todo.dueDate && <MetaRow icon={isOverdue ? <AlertTriangle className="h-3.5 w-3.5 text-red-500" /> : <CalendarClock className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Deadline" value={formatDate(todo.dueDate)} valueClass={isOverdue ? 'text-red-500 font-bold' : ''} />}
                    {todo.recurring && <MetaRow icon={<Repeat className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Recurring" value={todo.recurring === 'daily' ? 'Harian' : todo.recurring === 'weekly' ? 'Mingguan' : 'Bulanan'} />}
                    <MetaRow icon={<Clock className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Dibuat" value={formatRelativeDate(todo.createdAt)} />
                  </>
                )}
                <MetaRow icon={<Clock className="h-3.5 w-3.5 text-muted-foreground/50" />} label="Dicatat" value={formatDate(item.createdAt)} />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function MetaRow({ icon, label, value, valueClass }: { icon: React.ReactNode; label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="h-7 w-7 rounded-lg bg-surface-secondary flex items-center justify-center border border-border/20">{icon}</div>
      <div>
        <p className="text-[10px] text-muted-foreground/40 font-medium">{label}</p>
        <p className={cn('text-[12px] font-semibold', valueClass)}>{value}</p>
      </div>
    </div>
  );
}
