'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Check, ListTodo, Sparkles, Search, X, CheckCheck, AlertTriangle, CalendarClock, GripVertical, ChevronsDown } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DetailSheet } from '@/components/ui/DetailSheet';
import { Input, Textarea, Select } from '@/components/ui/FormElements';
import { ProgressBar } from '@/components/ui/Progress';
import { cn, formatRelativeDate } from '@/lib/utils';
import { haptic } from '@/lib/haptics';
import { useConfetti } from '@/lib/confetti';
import { SwipeableItem } from '@/components/ui/SwipeableItem';
import type { Category, Priority, Todo, RecurringType } from '@/types';

const CATEGORY_OPTIONS = [
  { value: 'pekerjaan', label: 'Pekerjaan' },
  { value: 'pribadi', label: 'Pribadi' },
  { value: 'finansial', label: 'Finansial' },
  { value: 'belajar', label: 'Belajar' },
];
const PRIORITY_OPTIONS = [
  { value: 'high', label: '🔴 High' },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'low', label: '🟢 Low' },
];
const PRIORITY_CHIP: Record<Priority, string> = {
  high: 'chip-danger',
  medium: 'chip-warning',
  low: 'chip-success',
};
const PRIORITY_BORDER: Record<Priority, string> = {
  high: 'border-l-[3px] border-l-red-400/70',
  medium: 'border-l-[3px] border-l-amber-400/70',
  low: 'border-l-[3px] border-l-emerald-400/70',
};
const CATEGORY_CHIP: Record<Category, string> = {
  pekerjaan: 'chip-accent',
  pribadi: 'chip-success',
  finansial: 'chip-warning',
  belajar: 'chip-purple',
};
const RECURRING_OPTIONS = [
  { value: '', label: 'Tidak' },
  { value: 'daily', label: '📅 Harian' },
  { value: 'weekly', label: '📆 Mingguan' },
  { value: 'monthly', label: '🗓️ Bulanan' },
];
type FilterTab = 'all' | 'active' | 'done';

function isOverdue(dueDate?: string): boolean {
  if (!dueDate) return false;
  return dueDate < new Date().toISOString().slice(0, 10);
}

function formatDueDate(dueDate: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  if (dueDate === today) return 'Hari ini';
  if (dueDate === tomorrow) return 'Besok';
  if (dueDate < today) {
    const diff = Math.floor((new Date(today).getTime() - new Date(dueDate).getTime()) / 86400000);
    return `${diff} hari lalu`;
  }
  const diff = Math.floor((new Date(dueDate).getTime() - new Date(today).getTime()) / 86400000);
  if (diff <= 7) return `${diff} hari lagi`;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(dueDate));
}

export function TodosPage() {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editTodo, setEditTodo] = useState<Todo | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailTodo, setDetailTodo] = useState<Todo | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);

  const { todos, addTodo, updateTodo, toggleTodo, deleteTodo, batchDeleteTodos, batchCompleteTodos, undoDelete, getTodoProgress, addSubtask, toggleSubtask, deleteSubtask, reorderTodos } = useStore();
  const { toast } = useToast();
  const { total, completed, percent } = getTodoProgress();
  useConfetti(percent === 100 && total > 0);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return todos
      .filter((t) => {
        if (filter === 'active') return !t.completed;
        if (filter === 'done') return t.completed;
        return true;
      })
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        // Overdue first
        const aOverdue = isOverdue(a.dueDate) ? 0 : 1;
        const bOverdue = isOverdue(b.dueDate) ? 0 : 1;
        if (aOverdue !== bOverdue) return aOverdue - bOverdue;
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
  }, [todos, filter, searchQuery]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('pekerjaan');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [recurring, setRecurring] = useState<RecurringType>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const openAdd = useCallback(() => {
    setEditTodo(null);
    setTitle('');
    setDescription('');
    setCategory('pekerjaan');
    setPriority('medium');
    setDueDate('');
    setRecurring(null);
    setBulkMode(false);
    setBulkText('');
    setFormOpen(true);
  }, []);

  const openEdit = (todo: Todo) => {
    setEditTodo(todo);
    setTitle(todo.title);
    setDescription(todo.description);
    setCategory(todo.category);
    setPriority(todo.priority);
    setDueDate(todo.dueDate || '');
    setRecurring(todo.recurring || null);
    setFormOpen(true);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleNew = () => openAdd();
    const handleEsc = () => {
      if (formOpen) setFormOpen(false);
      else if (batchMode) { setBatchMode(false); setSelected(new Set()); }
    };
    document.addEventListener('app:new-item', handleNew);
    document.addEventListener('app:escape', handleEsc);
    return () => {
      document.removeEventListener('app:new-item', handleNew);
      document.removeEventListener('app:escape', handleEsc);
    };
  }, [openAdd, formOpen, batchMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editTodo) {
      updateTodo(editTodo.id, { title: title.trim(), description: description.trim(), category, priority, dueDate: dueDate || undefined, recurring: recurring || undefined });
      toast('Tugas diperbarui');
    } else {
      addTodo({ title: title.trim(), description: description.trim(), category, priority, dueDate: dueDate || undefined, recurring: recurring || undefined });
      toast('Tugas ditambahkan');
    }
    setFormOpen(false);
  };

  const handleToggle = (id: string) => {
    haptic('medium');
    toggleTodo(id);
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteTodo(deleteId);
      toast('Tugas dihapus', 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
      setDeleteId(null);
    }
  };

  const handleSwipeDelete = (id: string) => {
    deleteTodo(id);
    toast('Tugas dihapus', 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
  };

  const handleBulkAdd = () => {
    const lines = bulkText.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    lines.forEach(line => {
      addTodo({ title: line, description: '', category, priority });
    });
    toast(`${lines.length} tugas ditambahkan`);
    setFormOpen(false);
    setBulkMode(false);
    setBulkText('');
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBatchDelete = () => {
    const ids = Array.from(selected);
    batchDeleteTodos(ids);
    toast(`${ids.length} tugas dihapus`, 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
    setBatchMode(false);
    setSelected(new Set());
  };

  const handleBatchComplete = () => {
    const ids = Array.from(selected);
    batchCompleteTodos(ids);
    toast(`${ids.length} tugas diselesaikan`);
    setBatchMode(false);
    setSelected(new Set());
  };

  const handleLongPress = (id: string) => {
    haptic('heavy');
    setBatchMode(true);
    setSelected(new Set([id]));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const ids = filtered.map(t => t.id);
      const oldIndex = ids.indexOf(active.id as string);
      const newIndex = ids.indexOf(over.id as string);
      const newIds = [...ids];
      newIds.splice(oldIndex, 1);
      newIds.splice(newIndex, 0, active.id as string);
      reorderTodos(newIds);
    }
  };

  const VISIBLE_COUNT = 6;
  const visibleItems = showAll ? filtered : filtered.slice(0, VISIBLE_COUNT);
  const hasMore = filtered.length > VISIBLE_COUNT;

  const FILTERS: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: total },
    { id: 'active', label: 'Aktif', count: total - completed },
    { id: 'done', label: 'Selesai', count: completed },
  ];

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Progress Card */}
      <div className="hero-gradient hero-card rounded-2xl p-4 shadow-elevated">
        <div className="flex items-center justify-between relative z-10 mb-3">
          <div>
            <p className="text-[9px] font-bold text-white/50 uppercase tracking-wider">Progress To Do</p>
            <p className="text-[10px] text-white/40 mt-0.5">{completed} dari {total} tugas selesai</p>
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-[28px] font-extrabold text-white leading-none">{percent}</p>
            <p className="text-[11px] text-white/50 font-bold">%</p>
          </div>
        </div>
        <div className="relative z-10">
          <ProgressBar value={percent} size="md" className="!bg-white/12 [&>div]:!bg-emerald-400" />
        </div>
        {percent === 100 && total > 0 && (
          <div className="relative z-10 mt-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <p className="text-[10px] text-amber-200 font-bold">Semua tugas selesai! 🎉</p>
          </div>
        )}
      </div>

      {/* Batch Mode Bar */}
      <AnimatePresence>
        {batchMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 p-2.5 rounded-xl bg-surface border border-border/30 shadow-card"
          >
            <span className="text-[11px] font-bold text-foreground/70 flex-1">{selected.size} dipilih</span>
            <button onClick={handleBatchComplete} className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold active:scale-95 flex items-center gap-1">
              <CheckCheck className="h-3 w-3" /> Done
            </button>
            <button onClick={handleBatchDelete} className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-bold active:scale-95 flex items-center gap-1">
              <Trash2 className="h-3 w-3" /> Hapus
            </button>
            <button onClick={() => { setBatchMode(false); setSelected(new Set()); }} className="px-2 py-1.5 rounded-lg text-muted-foreground/50 text-[10px] font-bold active:scale-95">
              Batal
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas..."
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-surface-secondary border border-border/40 text-[12px] font-medium placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-[3px] focus:ring-primary/8"
                autoFocus
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 active:scale-90">
                  <X className="h-3.5 w-3.5 text-muted-foreground/40" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 items-center overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all press-scale flex items-center gap-1.5',
              filter === f.id
                ? 'bg-primary/10 text-primary border border-primary/20'
                : 'bg-surface-secondary text-muted-foreground/40 border border-transparent'
            )}
          >
            {f.label}
            <span className={cn(
              'min-w-[16px] h-4 px-1 rounded-full text-[8px] font-bold flex items-center justify-center',
              filter === f.id ? 'bg-primary/15 text-primary' : 'bg-surface-tertiary text-muted-foreground/30'
            )}>
              {f.count}
            </span>
          </button>
        ))}
        <div className="ml-auto shrink-0">
          {todos.length > 0 && (
            <button onClick={() => setSearchOpen(!searchOpen)} className={cn('h-7 w-7 rounded-full flex items-center justify-center active:scale-90', searchOpen ? 'bg-primary/10' : 'hover:bg-surface-secondary')}>
              <Search className={cn('h-3.5 w-3.5', searchOpen ? 'text-primary' : 'text-muted-foreground/40')} />
            </button>
          )}
        </div>
      </div>

      {/* Todo List */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={filtered.map(t => t.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2.5">
            <AnimatePresence mode="popLayout">
              {filtered.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
              <div className="float-subtle inline-block">
                <div className="h-16 w-16 rounded-2xl bg-surface-secondary flex items-center justify-center mx-auto border border-border/30">
                  <ListTodo className="h-7 w-7 text-muted-foreground/20" />
                </div>
              </div>
              <p className="text-caption text-muted-foreground/40 mt-4 font-bold">
                {searchQuery ? `Tidak ditemukan "${searchQuery}"` : filter === 'done' ? 'Belum ada tugas selesai' : filter === 'active' ? 'Semua tugas sudah done! 🎉' : 'Belum ada tugas'}
              </p>
              <p className="text-micro text-muted-foreground/25 mt-1">
                {searchQuery ? 'Coba kata kunci lain' : 'Atur apa yang mau kamu kerjakan'}
              </p>
              {filter !== 'done' && !searchQuery && (
                <button onClick={openAdd} className="mt-4 px-4 py-2 rounded-full btn-gradient text-white text-[11px] font-bold shadow-md press-scale">
                  + Tambah Tugas
                </button>
              )}
            </motion.div>
          ) : (
            visibleItems.map((todo, i) => (
              <motion.div key={todo.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -80, height: 0 }} transition={{ delay: i * 0.02 }} layout>
                <SwipeableItem onDelete={() => handleSwipeDelete(todo.id)} onEdit={() => openEdit(todo)} disabled={batchMode}>
                  <Card
                    className={cn(
                      '!p-0 overflow-hidden cursor-pointer hover:shadow-elevated transition-shadow !rounded-2xl',
                      !todo.completed && PRIORITY_BORDER[todo.priority],
                      todo.completed && 'opacity-60',
                      batchMode && selected.has(todo.id) && 'ring-2 ring-primary/40'
                    )}
                    onClick={() => batchMode ? toggleSelect(todo.id) : setDetailTodo(todo)}
                  >
                    <div className="p-3 flex items-start gap-3">
                      {batchMode ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleSelect(todo.id); }}
                          className={cn(
                            'mt-0.5 shrink-0 h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all',
                            selected.has(todo.id) ? 'border-primary bg-primary' : 'border-border'
                          )}
                        >
                          {selected.has(todo.id) && <Check className="h-3 w-3 text-white" />}
                        </button>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleToggle(todo.id); }}
                          onContextMenu={(e) => { e.preventDefault(); handleLongPress(todo.id); }}
                          className={cn(
                            'mt-0.5 shrink-0 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all active:scale-90',
                            todo.completed
                              ? 'border-success bg-success shadow-sm shadow-emerald-500/20'
                              : 'border-border hover:border-primary/40'
                          )}
                        >
                          {todo.completed && <Check className="h-2.5 w-2.5 text-white checkmark-pop" />}
                        </button>
                      )}

                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-[12px] font-semibold truncate leading-tight',
                          todo.completed && 'line-through text-muted-foreground/40'
                        )}>
                          {todo.title}
                        </p>
                        {todo.description && !todo.completed && (
                          <p className="text-[11px] text-muted-foreground/40 mt-0.5 line-clamp-1">{todo.description}</p>
                        )}
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className={cn('chip', PRIORITY_CHIP[todo.priority])}>{todo.priority}</span>
                          <span className={cn('chip', CATEGORY_CHIP[todo.category])}>{CATEGORY_OPTIONS.find(o => o.value === todo.category)?.label}</span>
                          {todo.dueDate && !todo.completed && (
                            <span className={cn(
                              'chip flex items-center gap-0.5',
                              isOverdue(todo.dueDate) ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                            )}>
                              {isOverdue(todo.dueDate) ? <AlertTriangle className="h-2.5 w-2.5" /> : <CalendarClock className="h-2.5 w-2.5" />}
                              {formatDueDate(todo.dueDate)}
                            </span>
                          )}
                          {!todo.dueDate && <span className="text-micro text-muted-foreground/25">{formatRelativeDate(todo.createdAt)}</span>}
                        </div>
                      </div>

                      {!batchMode && (
                        <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => openEdit(todo)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-90">
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground/30" />
                          </button>
                          <button onClick={() => setDeleteId(todo.id)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-destructive-soft active:scale-90">
                            <Trash2 className="h-3.5 w-3.5 text-destructive/50" />
                          </button>
                        </div>
                      )}
                    </div>
                  </Card>
                </SwipeableItem>
              </motion.div>
            ))
          )}
            </AnimatePresence>

            {/* Show More */}
            {hasMore && !showAll && (
              <button onClick={() => setShowAll(true)} className="w-full py-2.5 rounded-xl bg-surface-secondary border border-border/30 text-[11px] font-bold text-muted-foreground/50 flex items-center justify-center gap-1.5 press-scale hover:bg-surface-tertiary">
                <ChevronsDown className="h-3.5 w-3.5" /> Lihat semua ({filtered.length - VISIBLE_COUNT} lagi)
              </button>
            )}
            {showAll && hasMore && (
              <button onClick={() => setShowAll(false)} className="w-full py-2 rounded-xl text-[10px] font-medium text-muted-foreground/40 press-scale">
                Tutup
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>

      {/* FAB */}
      {!batchMode && (
        <button
          onClick={openAdd}
          className="fixed bottom-[100px] right-5 h-[52px] w-[52px] rounded-full btn-gradient text-white shadow-elevated flex items-center justify-center active:scale-90 z-30"
        >
          <Plus className="h-5 w-5" />
        </button>
      )}

      {/* Detail Sheet */}
      <DetailSheet open={!!detailTodo} onClose={() => setDetailTodo(null)} item={detailTodo} type="todo" />

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editTodo ? 'Edit Tugas' : 'Tambah Tugas'}>
        {!editTodo && !bulkMode ? (
          <div className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Judul Tugas" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apa yang mau dikerjakan?" required />
              <Textarea label="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail singkat..." />
              <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
              <Select label="Prioritas" options={PRIORITY_OPTIONS} value={priority} onChange={(e) => setPriority(e.target.value as Priority)} />
              <Input label="Deadline (opsional)" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              <Select label="Recurring" options={RECURRING_OPTIONS} value={recurring || ''} onChange={(e) => setRecurring((e.target.value || null) as RecurringType)} />
              <Button type="submit" size="lg" className="w-full mt-2">Tambah Tugas</Button>
            </form>
            <button onClick={() => setBulkMode(true)} className="w-full text-center text-[11px] text-primary font-bold py-2">
              + Tambah banyak sekaligus (Bulk)
            </button>
          </div>
        ) : !editTodo && bulkMode ? (
          <div className="space-y-4">
            <p className="text-[11px] text-muted-foreground/60">Tulis satu tugas per baris:</p>
            <Textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder={"Buat laporan\nReview PR\nMeeting jam 2"} className="min-h-[120px]" />
            <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
            <Select label="Prioritas" options={PRIORITY_OPTIONS} value={priority} onChange={(e) => setPriority(e.target.value as Priority)} />
            <Button size="lg" className="w-full" onClick={handleBulkAdd}>Tambah {bulkText.split('\n').filter(l => l.trim()).length} Tugas</Button>
            <button onClick={() => setBulkMode(false)} className="w-full text-center text-[11px] text-muted-foreground/50 font-medium py-1">
              ← Kembali ke form biasa
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Judul Tugas" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apa yang mau dikerjakan?" required />
            <Textarea label="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail singkat..." />
            <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
            <Select label="Prioritas" options={PRIORITY_OPTIONS} value={priority} onChange={(e) => setPriority(e.target.value as Priority)} />
            <Input label="Deadline (opsional)" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            <Select label="Recurring" options={RECURRING_OPTIONS} value={recurring || ''} onChange={(e) => setRecurring((e.target.value || null) as RecurringType)} />
            <Button type="submit" size="lg" className="w-full mt-2">Simpan Perubahan</Button>
          </form>
        )}
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog open={!!deleteId} title="Hapus Tugas?" message="Tugas ini akan dihapus permanen." onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
