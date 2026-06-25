'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Calendar, Briefcase, User, DollarSign, BookOpen, FolderOpen, Search, X } from 'lucide-react';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Textarea, Select } from '@/components/ui/FormElements';
import { ProgressBar } from '@/components/ui/Progress';
import { cn, formatDate } from '@/lib/utils';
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

export function QuarterlyPage() {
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

  const { getWorkLogsByQuarter, addWorkLog, updateWorkLog, deleteWorkLog, getQuarterCount } = useStore();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const logs = getWorkLogsByQuarter(activeQ);
  const totalAll = QUARTERS.reduce((sum, q) => sum + getQuarterCount(q), 0);

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter(l => l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q));
  }, [logs, searchQuery]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('pekerjaan');
  const [completedAt, setCompletedAt] = useState(new Date().toISOString().slice(0, 10));

  const openAdd = () => {
    setEditLog(null);
    setTitle('');
    setDescription('');
    setCategory('pekerjaan');
    setCompletedAt(new Date().toISOString().slice(0, 10));
    setFormOpen(true);
  };

  const openEdit = (log: WorkLog) => {
    setEditLog(log);
    setTitle(log.title);
    setDescription(log.description);
    setCategory(log.category);
    setCompletedAt(log.completedAt);
    setFormOpen(true);
  };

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
      toast('Catatan dihapus', 'error');
      setDeleteId(null);
    }
  };

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Quarter Tabs */}
      <div className="flex gap-1.5 p-1.5 bg-surface rounded-2xl border border-border/30 shadow-subtle">
        {QUARTERS.map((q) => (
          <button
            key={q}
            onClick={() => setActiveQ(q)}
            className={cn(
              'flex-1 relative py-2.5 rounded-xl text-[11px] font-bold transition-all press-scale',
              activeQ === q ? 'text-white' : 'text-muted-foreground/50'
            )}
          >
            {activeQ === q && (
              <motion.div layoutId="q-tab" className="absolute inset-0 btn-gradient rounded-xl shadow-md shadow-sky-900/20" transition={{ type: 'spring', stiffness: 400, damping: 28 }} />
            )}
            <span className="relative z-10 flex flex-col items-center gap-0.5">
              <span className="text-[12px]">{Q_EMOJI[q]}</span>
              <span>{q}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Summary Card — Hero style */}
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
          <p className="text-[9px] text-white/30 mt-1.5">{logs.length} dari total {totalAll} pekerjaan tahun ini</p>
        </div>
        {/* Category breakdown */}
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

      {/* Section Header + Search */}
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-muted-foreground/60">Daftar Pekerjaan</p>
        <div className="flex items-center gap-2">
          <p className="text-[10px] text-muted-foreground/30">{filteredLogs.length} item</p>
          {logs.length > 0 && (
            <button onClick={() => setSearchOpen(!searchOpen)} className="h-6 w-6 rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-90">
              <Search className="h-3.5 w-3.5 text-muted-foreground/40" />
            </button>
          )}
        </div>
      </div>

      {searchOpen && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari catatan..."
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
                {searchQuery ? `Tidak ditemukan "${searchQuery}"` : `Belum ada catatan di ${activeQ}`}
              </p>
              <p className="text-micro text-muted-foreground/25 mt-1">
                {searchQuery ? 'Coba kata kunci lain' : 'Catat pekerjaan yang sudah kamu selesaikan'}
              </p>
              {!searchQuery && (
                <button onClick={openAdd} className="mt-4 px-4 py-2 rounded-full btn-gradient text-white text-[11px] font-bold shadow-md press-scale">
                  + Tambah Catatan
                </button>
              )}
            </motion.div>
          ) : (
            filteredLogs.map((log, i) => (
              <motion.div key={log.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ delay: i * 0.03 }}>
                <Card className={cn('!p-0 overflow-hidden', CATEGORY_BORDER[log.category])}>
                  <div className="p-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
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
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => openEdit(log)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-90">
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground/30" />
                      </button>
                      <button onClick={() => setDeleteId(log.id)} className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-destructive-soft active:scale-90">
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
        className="fixed bottom-[86px] right-5 h-13 w-13 rounded-full btn-gradient text-white shadow-elevated flex items-center justify-center active:scale-90 z-30 h-[52px] w-[52px]"
      >
        <Plus className="h-5 w-5" />
      </button>

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editLog ? 'Edit Catatan' : 'Tambah Catatan'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Judul Pekerjaan" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apa yang sudah diselesaikan?" required />
          <Textarea label="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail singkat..." />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value as Category)} />
            <Input label="Tanggal Selesai" type="date" value={completedAt} onChange={(e) => setCompletedAt(e.target.value)} />
          </div>
          <Button type="submit" size="lg" className="w-full mt-2">{editLog ? 'Simpan Perubahan' : 'Tambah Catatan'}</Button>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog open={!!deleteId} title="Hapus Catatan?" message="Catatan ini akan dihapus permanen." onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
