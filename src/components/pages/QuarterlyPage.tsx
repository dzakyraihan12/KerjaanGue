'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { Plus, Pencil, Trash2, Calendar, Briefcase, User, DollarSign, BookOpen, FolderOpen, Search, X, CheckCheck, ChevronLeft, ChevronRight, ChevronsDown } from 'lucide-react';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DetailSheet } from '@/components/ui/DetailSheet';
import { Input, Textarea, Select } from '@/components/ui/FormElements';
import { ProgressBar } from '@/components/ui/Progress';
import { cn, formatDate } from '@/lib/utils';
import { haptic } from '@/lib/haptics';
import type { Quarter, Category, WorkLog } from '@/types';

const QUARTERS: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4'];
const Q_LABELS: Record<Quarter, string> = { Q1: 'Jan — Mar', Q2: 'Apr — Jun', Q3: 'Jul — Sep', Q4: 'Okt — Des' };
const Q_EMOJI: Record<Quarter, string> = { Q1: '🌱', Q2: '☀️', Q3: '🍂', Q4: '❄️' };
const CATEGORY_OPTIONS = [
  { value: 'pekerjaan', label: 'Pekerjaan' },
  { value: 'pribadi', label: 'Pribadi' },
  { value: 'finansial', label: 'Finansial' },
  { value: 'belajar', label: 'Belajar' },
];
const CATEGORY_ICONS: Record<Category, React.ReactNode> = {
  pekerjaan: <Briefcase className="h-3 w-3" />,
  pribadi: <User className="h-3 w-3" />,
  finansial: <DollarSign className="h-3 w-3" />,
  belajar: <BookOpen className="h-3 w-3" />,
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

function SwipeableCard({ children, onDelete, disabled }: { children: React.ReactNode; onDelete: () => void; disabled?: boolean }) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = () => setIsDragging(true);
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    setIsDragging(false);
    if (info.offset.x < -100 && !disabled) {
      haptic('medium');
      onDelete();
    }
  };

  if (disabled) return <>{children}</>;

  return (
    <div className="relative">
      {isDragging && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-l from-red-500 via-red-400 to-transparent flex items-center justify-end pr-5 pointer-events-none">
          <Trash2 className="h-4 w-4 text-white" />
        </div>
      )}
      <motion.div
        drag="x"
        dragConstraints={{ left: -100, right: 0 }}
        dragElastic={{ left: 0.2, right: 0 }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        style={{ touchAction: 'pan-y' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function QuarterlyPage() {
  const [activeYear, setActiveYear] = useState(new Date().getFullYear());
  const [activeQ, setActiveQ] = useState<Quarter>(() => {
    const m = new Date().getMonth();
    if (m < 3) return 'Q1';
    if (m < 6) return 'Q2';
    if (m < 9) return 'Q3';
    return 'Q4';
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editLog, setEditLog] = useState<WorkLog | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailLog, setDetailLog] = useState<WorkLog | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);

  const { getWorkLogsByQuarter, addWorkLog, updateWorkLog, deleteWorkLog, batchDeleteWorkLogs, undoDelete, getQuarterCount } = useStore();
  const { toast } = useToast();

  const logs = useMemo(() => {
    return getWorkLogsByQuarter(activeQ).filter(l => {
      const year = new Date(l.completedAt).getFullYear();
      return year === activeYear;
    });
  }, [getWorkLogsByQuarter, activeQ, activeYear]);
  const totalAll = QUARTERS.reduce((sum, q) => sum + getWorkLogsByQuarter(q).filter(l => new Date(l.completedAt).getFullYear() === activeYear).length, 0);

  const filteredLogs = useMemo(() => {
    let result = logs;
    if (categoryFilter !== 'all') {
      result = result.filter(l => l.category === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(l => l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q));
    }
    return result;
  }, [logs, searchQuery, categoryFilter]);

  const VISIBLE_COUNT = 5;
  const visibleLogs = showAll ? filteredLogs : filteredLogs.slice(0, VISIBLE_COUNT);
  const hasMore = filteredLogs.length > VISIBLE_COUNT;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('pekerjaan');
  const [completedAt, setCompletedAt] = useState(new Date().toISOString().slice(0, 10));

  const openAdd = useCallback(() => {
    setEditLog(null);
    setTitle('');
    setDescription('');
    setCategory('pekerjaan');
    setCompletedAt(new Date().toISOString().slice(0, 10));
    setFormOpen(true);
  }, []);

  const openEdit = (log: WorkLog) => {
    setEditLog(log);
    setTitle(log.title);
    setDescription(log.description);
    setCategory(log.category);
    setCompletedAt(log.completedAt);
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
    if (editLog) {
      updateWorkLog(editLog.id, { title: title.trim(), description: description.trim(), category, completedAt });
      toast('Catatan diperbarui');
    } else {
      addWorkLog({ title: title.trim(), description: description.trim(), category, quarter: activeQ, completedAt });
      toast('Catatan ditambahkan');
    }
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteWorkLog(deleteId);
      toast('Catatan dihapus', 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
      setDeleteId(null);
    }
  };

  const handleSwipeDelete = (id: string) => {
    deleteWorkLog(id);
    toast('Catatan dihapus', 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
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
    batchDeleteWorkLogs(ids);
    toast(`${ids.length} catatan dihapus`, 'error', () => { undoDelete(); toast('Berhasil di-undo!'); });
    setBatchMode(false);
    setSelected(new Set());
  };

  const handleLongPress = (id: string) => {
    haptic('heavy');
    setBatchMode(true);
    setSelected(new Set([id]));
  };

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Year + Quarter Tabs */}
      <div className="flex items-center gap-2">
        <button onClick={() => setActiveYear(y => y - 1)} className="h-8 w-8 rounded-lg bg-surface-secondary border border-border/30 flex items-center justify-center active:scale-90">
          <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
        </button>
        <span className="text-[13px] font-bold text-foreground min-w-[44px] text-center">{activeYear}</span>
        <button onClick={() => setActiveYear(y => y + 1)} className="h-8 w-8 rounded-lg bg-surface-secondary border border-border/30 flex items-center justify-center active:scale-90">
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
        </button>
        <div className="flex-1 flex gap-1 p-1 bg-surface rounded-xl border border-border/30 shadow-subtle ml-2">
        {QUARTERS.map((q) => (
          <button
            key={q}
            onClick={() => setActiveQ(q)}
            className={cn(
              'flex-1 relative py-2 rounded-lg text-[10px] font-bold transition-all press-scale',
              activeQ === q ? 'text-white' : 'text-muted-foreground/50'
            )}
          >
            {activeQ === q && (
              <motion.div layoutId="q-tab" className="absolute inset-0 btn-gradient rounded-lg shadow-md shadow-sky-900/20" transition={{ type: 'spring', stiffness: 400, damping: 28 }} />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1">
              <span>{Q_EMOJI[q]}</span>
              <span>{q}</span>
            </span>
          </button>
        ))}
        </div>
      </div>

      {/* Summary Card */}
      <div className="hero-gradient hero-card rounded-2xl p-4 shadow-elevated">
        <div className="flex items-center justify-between relative z-10">
          <div>
            <p className="text-[9px] font-bold text-white/50 uppercase tracking-wider">Triwulan {activeQ}</p>
            <p className="text-[11px] text-white/40 mt-0.5">{Q_LABELS[activeQ]}</p>
          </div>
          <div className="text-right">
            <p className="text-[28px] font-extrabold text-white leading-none">{logs.length}</p>
            <p className="text-[9px] text-white/40 mt-1">pekerjaan selesai</p>
          </div>
        </div>
        <div className="relative z-10 mt-3">
          <ProgressBar value={totalAll > 0 ? (logs.length / totalAll) * 100 : 0} variant="success" size="xs" className="!bg-white/12 [&>div]:!bg-white/80" />
          <p className="text-[9px] text-white/30 mt-1.5">{logs.length} dari total {totalAll} pekerjaan di {activeYear}</p>
        </div>
        {logs.length > 0 && (
          <div className="relative z-10 flex gap-2 mt-3 flex-wrap">
            {(['pekerjaan', 'pribadi', 'finansial', 'belajar'] as Category[]).map((cat) => {
              const count = logs.filter(l => l.category === cat).length;
              if (count === 0) return null;
              return (
                <span key={cat} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold bg-white/10 text-white/60 border border-white/8">
                  {CATEGORY_ICONS[cat]} {count}
                </span>
              );
            })}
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
            <button onClick={handleBatchDelete} className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-bold active:scale-95 flex items-center gap-1">
              <Trash2 className="h-3 w-3" /> Hapus
            </button>
            <button onClick={() => { setBatchMode(false); setSelected(new Set()); }} className="px-2 py-1.5 rounded-lg text-muted-foreground/50 text-[10px] font-bold active:scale-95">
              Batal
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section Header + Search + Category Filter */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-muted-foreground/60">Daftar Pekerjaan</p>
          <div className="flex items-center gap-2">
            <p className="text-[10px] text-muted-foreground/30">{filteredLogs.length} item</p>
            {logs.length > 0 && (
              <button onClick={() => setSearchOpen(!searchOpen)} className={cn('h-6 w-6 rounded-full flex items-center justify-center active:scale-90', searchOpen ? 'bg-primary/10' : 'hover:bg-surface-secondary')}>
                <Search className={cn('h-3.5 w-3.5', searchOpen ? 'text-primary' : 'text-muted-foreground/40')} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        {logs.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setCategoryFilter('all')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all press-scale',
                categoryFilter === 'all' ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-surface-secondary text-muted-foreground/40 border border-transparent'
              )}
            >
              Semua
            </button>
            {CATEGORY_OPTIONS.map(cat => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value as Category)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all press-scale flex items-center gap-1',
                  categoryFilter === cat.value ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-surface-secondary text-muted-foreground/40 border border-transparent'
                )}
              >
                {CATEGORY_ICONS[cat.value as Category]} {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari catatan..."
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

      {/* List */}
      <div className="space-y-2.5">
        <AnimatePresence mode="popLayout">
          {filteredLogs.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
              <div className="float-subtle inline-block">
                <div className="h-16 w-16 rounded-2xl bg-surface-secondary flex items-center justify-center mx-auto border border-border/30">
                  <FolderOpen className="h-7 w-7 text-muted-foreground/20" />
                </div>
              </div>
              <p className="text-caption text-muted-foreground/40 mt-4 font-bold">
                {searchQuery ? `Tidak ditemukan "${searchQuery}"` : categoryFilter !== 'all' ? `Belum ada catatan ${categoryFilter}` : `Belum ada catatan di ${activeQ}`}
              </p>
              <p className="text-micro text-muted-foreground/25 mt-1">
                {searchQuery ? 'Coba kata kunci lain' : 'Catat pekerjaan yang sudah kamu selesaikan'}
              </p>
              {!searchQuery && categoryFilter === 'all' && (
                <button onClick={openAdd} className="mt-4 px-4 py-2 rounded-full btn-gradient text-white text-[11px] font-bold shadow-md press-scale">
                  + Tambah Catatan
                </button>
              )}
            </motion.div>
          ) : (
            visibleLogs.map((log, i) => (
              <motion.div key={log.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -80, height: 0 }} transition={{ delay: i * 0.03 }}>
                <SwipeableCard onDelete={() => handleSwipeDelete(log.id)} disabled={batchMode}>
                  <Card
                    className={cn(
                      '!p-0 overflow-hidden cursor-pointer hover:shadow-elevated transition-shadow !rounded-2xl',
                      CATEGORY_BORDER[log.category],
                      batchMode && selected.has(log.id) && 'ring-2 ring-primary/40'
                    )}
                    onClick={() => batchMode ? toggleSelect(log.id) : setDetailLog(log)}
                  >
                    <div className="p-3 flex items-start gap-3">
                      {batchMode && (
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleSelect(log.id); }}
                          className={cn(
                            'mt-0.5 shrink-0 h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all',
                            selected.has(log.id) ? 'border-primary bg-primary' : 'border-border'
                          )}
                        >
                          {selected.has(log.id) && <CheckCheck className="h-3 w-3 text-white" />}
                        </button>
                      )}
                      <div className="flex-1 min-w-0" onContextMenu={(e) => { e.preventDefault(); handleLongPress(log.id); }}>
                        <p className="text-title truncate">{log.title}</p>
                        {log.description && <p className="text-caption text-muted-foreground/50 mt-0.5 line-clamp-2">{log.description}</p>}
                        <div className="flex items-center gap-2 mt-2">
                          <span className={cn('chip', CATEGORY_CHIP[log.category])}>
                            {CATEGORY_ICONS[log.category]} {CATEGORY_OPTIONS.find(o => o.value === log.category)?.label}
                          </span>
                          <span className="text-micro text-muted-foreground/30 flex items-center gap-0.5">
                            <Calendar className="h-2.5 w-2.5" /> {formatDate(log.completedAt)}
                          </span>
                        </div>
                      </div>
                      {!batchMode && (
                        <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => openEdit(log)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-90">
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground/30" />
                          </button>
                          <button onClick={() => setDeleteId(log.id)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-destructive-soft active:scale-90">
                            <Trash2 className="h-3.5 w-3.5 text-destructive/50" />
                          </button>
                        </div>
                      )}
                    </div>
                  </Card>
                </SwipeableCard>
              </motion.div>
            ))
          )}
        </AnimatePresence>

        {/* Show More */}
        {hasMore && !showAll && (
          <button onClick={() => setShowAll(true)} className="w-full py-2.5 rounded-xl bg-surface-secondary border border-border/30 text-[11px] font-bold text-muted-foreground/50 flex items-center justify-center gap-1.5 press-scale hover:bg-surface-tertiary">
            <ChevronsDown className="h-3.5 w-3.5" /> Lihat semua ({filteredLogs.length - VISIBLE_COUNT} lagi)
          </button>
        )}
        {showAll && hasMore && (
          <button onClick={() => setShowAll(false)} className="w-full py-2 rounded-xl text-[10px] font-medium text-muted-foreground/40 press-scale">
            Tutup
          </button>
        )}
      </div>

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
      <DetailSheet open={!!detailLog} onClose={() => setDetailLog(null)} item={detailLog} type="worklog" />

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editLog ? 'Edit Catatan' : 'Tambah Catatan'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Judul Pekerjaan" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apa yang sudah diselesaikan?" required />
          <Textarea label="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail singkat..." />
          <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
          <Input label="Tanggal Selesai" type="date" value={completedAt} onChange={(e) => setCompletedAt(e.target.value)} />
          <Button type="submit" size="lg" className="w-full mt-2">{editLog ? 'Simpan Perubahan' : 'Tambah Catatan'}</Button>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog open={!!deleteId} title="Hapus Catatan?" message="Catatan ini akan dihapus permanen." onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
