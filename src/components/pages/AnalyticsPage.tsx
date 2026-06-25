'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Flame, TrendingUp, Target, Calendar, Briefcase, User, DollarSign, BookOpen } from 'lucide-react';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

const CATEGORY_COLORS: Record<Category, string> = {
  pekerjaan: 'bg-sky-500',
  pribadi: 'bg-emerald-500',
  finansial: 'bg-amber-500',
  belajar: 'bg-purple-500',
};
const CATEGORY_LABELS: Record<Category, string> = {
  pekerjaan: 'Pekerjaan',
  pribadi: 'Pribadi',
  finansial: 'Finansial',
  belajar: 'Belajar',
};

export function AnalyticsPage() {
  const { workLogs, todos, getStreak, getWeeklyCompleted } = useStore();
  const streak = getStreak();
  const weeklyDone = getWeeklyCompleted();

  const totalCompleted = todos.filter(t => t.completed).length;
  const totalLogs = workLogs.length;

  // Weekly heatmap (last 7 days)
  const heatmap = useMemo(() => {
    const days: { label: string; count: number; date: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][d.getDay()];
      const todosCount = todos.filter(t => t.completed && t.createdAt.slice(0, 10) === dateStr).length;
      const logsCount = workLogs.filter(w => w.createdAt.slice(0, 10) === dateStr).length;
      days.push({ label: dayLabel, count: todosCount + logsCount, date: dateStr });
    }
    return days;
  }, [todos, workLogs]);

  const maxHeatmap = Math.max(...heatmap.map(d => d.count), 1);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const cats: Category[] = ['pekerjaan', 'pribadi', 'finansial', 'belajar'];
    return cats.map(cat => ({
      category: cat,
      logs: workLogs.filter(w => w.category === cat).length,
      todos: todos.filter(t => t.category === cat && t.completed).length,
    }));
  }, [workLogs, todos]);

  const totalCatItems = categoryBreakdown.reduce((s, c) => s + c.logs + c.todos, 0) || 1;

  // Monthly trend (last 4 months)
  const monthlyTrend = useMemo(() => {
    const months: { label: string; count: number }[] = [];
    for (let i = 3; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth();
      const y = d.getFullYear();
      const label = d.toLocaleDateString('id-ID', { month: 'short' });
      const count = workLogs.filter(w => {
        const wd = new Date(w.completedAt);
        return wd.getMonth() === m && wd.getFullYear() === y;
      }).length + todos.filter(t => {
        if (!t.completed) return false;
        const td = new Date(t.createdAt);
        return td.getMonth() === m && td.getFullYear() === y;
      }).length;
      months.push({ label, count });
    }
    return months;
  }, [workLogs, todos]);

  const maxMonthly = Math.max(...monthlyTrend.map(m => m.count), 1);

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2">
        <StatCard icon={<Flame className="h-4 w-4 text-orange-400" />} value={streak} label="Hari Streak" color="from-orange-500/15 to-transparent" />
        <StatCard icon={<Target className="h-4 w-4 text-emerald-400" />} value={weeklyDone} label="Minggu Ini" color="from-emerald-500/15 to-transparent" />
        <StatCard icon={<TrendingUp className="h-4 w-4 text-sky-400" />} value={totalCompleted + totalLogs} label="Total Selesai" color="from-sky-500/15 to-transparent" />
      </div>

      {/* Weekly Heatmap */}
      <div className="bg-surface rounded-2xl border border-border/20 shadow-card p-4">
        <p className="text-[11px] font-bold text-muted-foreground/60 mb-3">Aktivitas 7 Hari Terakhir</p>
        <div className="flex items-end justify-between gap-1.5 h-20">
          {heatmap.map((day, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(day.count / maxHeatmap) * 100}%` }}
                transition={{ delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  'w-full rounded-md min-h-[4px]',
                  day.count === 0 ? 'bg-surface-secondary' : day.count >= maxHeatmap ? 'bg-primary' : 'bg-primary/50'
                )}
                style={{ maxHeight: '100%' }}
              />
              <span className="text-[8px] text-muted-foreground/40 font-bold">{day.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Trend */}
      <div className="bg-surface rounded-2xl border border-border/20 shadow-card p-4">
        <p className="text-[11px] font-bold text-muted-foreground/60 mb-3">Tren Bulanan</p>
        <div className="flex items-end justify-between gap-3 h-24">
          {monthlyTrend.map((month, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-bold text-foreground/70">{month.count}</span>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(month.count / maxMonthly) * 100}%` }}
                transition={{ delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="w-full rounded-lg bg-gradient-to-t from-primary to-primary-light min-h-[4px]"
                style={{ maxHeight: '100%' }}
              />
              <span className="text-[9px] text-muted-foreground/40 font-bold">{month.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-surface rounded-2xl border border-border/20 shadow-card p-4">
        <p className="text-[11px] font-bold text-muted-foreground/60 mb-3">Distribusi Kategori</p>
        <div className="space-y-2.5">
          {categoryBreakdown.map((cat) => {
            const total = cat.logs + cat.todos;
            const pct = Math.round((total / totalCatItems) * 100);
            return (
              <div key={cat.category} className="flex items-center gap-3">
                <div className={cn('h-2 w-2 rounded-full', CATEGORY_COLORS[cat.category])} />
                <span className="text-[11px] font-medium text-foreground/70 w-20">{CATEGORY_LABELS[cat.category]}</span>
                <div className="flex-1 h-2 rounded-full bg-surface-secondary overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className={cn('h-full rounded-full', CATEGORY_COLORS[cat.category])}
                  />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/50 w-8 text-right">{total}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fun stats */}
      <div className="bg-surface rounded-2xl border border-border/20 shadow-card p-4 text-center">
        <p className="text-[10px] text-muted-foreground/40 font-medium">Total produktivitasmu</p>
        <p className="text-[32px] font-extrabold text-foreground mt-1">{totalCompleted + totalLogs}</p>
        <p className="text-[10px] text-muted-foreground/40">hal sudah kamu selesaikan 🎉</p>
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, color }: { icon: React.ReactNode; value: number; label: string; color: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-xl p-3 bg-gradient-to-br border border-border/20 shadow-card', color)}>
      <div className="relative z-10">
        {icon}
        <p className="text-[20px] font-extrabold text-foreground mt-1.5 leading-none">{value}</p>
        <p className="text-[8px] text-muted-foreground/50 font-bold uppercase mt-1">{label}</p>
      </div>
    </div>
  );
}
