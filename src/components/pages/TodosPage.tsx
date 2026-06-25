'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Check, ListTodo, Sparkles, Search, X } from 'lucide-react';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Textarea, Select } from '@/components/ui/FormElements';
import { ProgressBar } from '@/components/ui/Progress';
import { cn, formatRelativeDate } from '@/lib/utils';
import { haptic } from '@/lib/haptics';
import type { Category, Priority, Todo } from '@/types';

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
const CATEGORY_CHIP: Record<Category, string> = {
  pekerjaan: 'chip-accent',
  pribadi: 'chip-success',
  finansial: 'chip-warning',
  belajar: 'chip-purple',
};
const CATEGORY_BORDER: Record<Category, string> = {
  pekerjaan: 'category-border-pekerjaan',
  pribadi: 'category-border-pribadi',
  finansial: 'category-border-finansial',
  belajar: 'category-border-belajar',
};
type FilterTab = 'all' | 'active' | 'done';

export function TodosPage() {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editTodo, setEditTodo] = useState<Todo | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const { todos, addTodo, updateTodo, toggleTodo, deleteTodo, getTodoProgress } = useStore();
  const { toast } = useToast();
  const { total, completed, percent } = getTodoProgress();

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
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
  }, [todos, filter, searchQuery]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('pekerjaan');
  const [priority, setPriority] = useState<Priority>('medium');

  const openAdd = () => {
    setEditTodo(null);
    setTitle('');
    setDescription('');
    setCategory('pekerjaan');
    setPriority('medium');
    setFormOpen(true);
  };

  const openEdit = (todo: Todo) => {
    setEditTodo(todo);
    setTitle(todo.title);
    setDescription(todo.description);
    setCategory(todo.category);
    setPriority(todo.priority);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editTodo) {
      updateTodo(editTodo.id, { title: title.trim(), description: description.trim(), category, priority });
      toast('Tugas diperbarui');
    } else {
      addTodo({ title: title.trim(), description: description.trim(), category, priority });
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
      toast('Tugas dihapus', 'error');
      setDeleteId(null);
    }
  };

  const FILTERS: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: total },
    { id: 'active', label: 'Aktif', count: total - completed },
    { id: 'done', label: 'Selesai', count: completed },
  ];

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Progress Card — Gradient */}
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

      {/* Search */}
      {searchOpen && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tugas..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-surface-secondary border border-border/40 text-[12px] font-medium placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10"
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

      {/* Filter Tabs */}
      <div className="flex gap-2 items-center">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-[10px] font-bold transition-all press-scale flex items-center gap-1.5',
              filter === f.id
                ? 'bg-surface shadow-card border border-border/30 text-foreground'
                : 'text-muted-foreground/40'
            )}
          >
            {f.label}
            <span className={cn(
              'min-w-[16px] h-4 px-1 rounded-full text-[8px] font-bold flex items-center justify-center',
              filter === f.id ? 'bg-primary/10 text-primary' : 'bg-surface-secondary text-muted-foreground/30'
            )}>
              {f.count}
            </span>
          </button>
        ))}
        <div className="ml-auto">
          {todos.length > 0 && (
            <button onClick={() => setSearchOpen(!searchOpen)} className={cn('h-7 w-7 rounded-full flex items-center justify-center active:scale-90', searchOpen ? 'bg-primary/10' : 'hover:bg-surface-secondary')}>
              <Search className={cn('h-3.5 w-3.5', searchOpen ? 'text-primary' : 'text-muted-foreground/40')} />
            </button>
          )}
        </div>
      </div>

      {/* Todo List */}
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
                {filter === 'done' ? 'Belum ada tugas selesai' : filter === 'active' ? 'Semua tugas sudah done! 🎉' : 'Belum ada tugas'}
              </p>
              <p className="text-micro text-muted-foreground/25 mt-1">Atur apa yang mau kamu kerjakan</p>
              {filter !== 'done' && (
                <button onClick={openAdd} className="mt-4 px-4 py-2 rounded-full btn-gradient text-white text-[11px] font-bold shadow-md press-scale">
                  + Tambah Tugas
                </button>
              )}
            </motion.div>
          ) : (
            filtered.map((todo, i) => (
              <motion.div key={todo.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ delay: i * 0.02 }} layout>
                <Card className={cn('!p-0 overflow-hidden', !todo.completed && CATEGORY_BORDER[todo.category], todo.completed && 'opacity-50')}>
                  <div className="p-3 flex items-start gap-3">
                    {/* Toggle Checkbox */}
                    <button
                      onClick={() => handleToggle(todo.id)}
                      className={cn(
                        'mt-0.5 shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all active:scale-90',
                        todo.completed
                          ? 'border-success bg-success shadow-sm shadow-emerald-500/20'
                          : 'border-border hover:border-primary/40'
                      )}
                    >
                      {todo.completed && <Check className="h-3 w-3 text-white checkmark-pop" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className={cn('text-title truncate', todo.completed && 'line-through text-muted-foreground/40')}>{todo.title}</p>
                      {todo.description && <p className="text-caption text-muted-foreground/40 mt-0.5 line-clamp-1">{todo.description}</p>}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className={cn('chip', PRIORITY_CHIP[todo.priority])}>{todo.priority}</span>
                        <span className={cn('chip', CATEGORY_CHIP[todo.category])}>{CATEGORY_OPTIONS.find(o => o.value === todo.category)?.label}</span>
                        <span className="text-micro text-muted-foreground/25">{formatRelativeDate(todo.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => openEdit(todo)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-90">
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground/30" />
                      </button>
                      <button onClick={() => setDeleteId(todo.id)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-destructive-soft active:scale-90">
                        <Trash2 className="h-3.5 w-3.5 text-destructive/50" />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* FAB */}
      <button
        onClick={openAdd}
        className="fixed bottom-[86px] right-5 h-[52px] w-[52px] rounded-full btn-gradient text-white shadow-elevated flex items-center justify-center active:scale-90 z-30"
      >
        <Plus className="h-5 w-5" />
      </button>

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editTodo ? 'Edit Tugas' : 'Tambah Tugas'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Judul Tugas" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apa yang mau dikerjakan?" required />
          <Textarea label="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail singkat..." />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
            <Select label="Prioritas" options={PRIORITY_OPTIONS} value={priority} onChange={(e) => setPriority(e.target.value as Priority)} />
          </div>
          <Button type="submit" size="lg" className="w-full mt-2">{editTodo ? 'Simpan Perubahan' : 'Tambah Tugas'}</Button>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog open={!!deleteId} title="Hapus Tugas?" message="Tugas ini akan dihapus permanen." onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
