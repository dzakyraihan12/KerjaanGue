'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ClipboardList, CheckSquare, Download, Upload, Sun, Moon, Zap, WifiOff, TrendingUp, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/haptics';
import { useConfetti } from '@/lib/confetti';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { QuarterlyPage } from '@/components/pages/QuarterlyPage';
import { TodosPage } from '@/components/pages/TodosPage';
import { AnalyticsPage } from '@/components/pages/AnalyticsPage';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { Onboarding } from '@/components/ui/Onboarding';
import { WeeklyRecap } from '@/components/ui/WeeklyRecap';
import { useTheme } from 'next-themes';
import type { TabId } from '@/types';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Selamat malam 🌙';
  if (h < 11) return 'Selamat pagi ☀️';
  if (h < 15) return 'Selamat siang 🌤️';
  if (h < 18) return 'Selamat sore 🌅';
  return 'Selamat malam 🌙';
}

const tabs = [
  { id: 'quarterly' as TabId, label: 'Triwulan', icon: ClipboardList },
  { id: 'todos' as TabId, label: 'To Do', icon: CheckSquare },
  { id: 'analytics' as TabId, label: 'Statistik', icon: BarChart3 },
] as const;

export function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>('quarterly');
  const [showSplash, setShowSplash] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [showRecap, setShowRecap] = useState(false);
  const { load, isLoaded, exportData, importData, workLogs, todos, getOverdueTodos, getTodoProgress, hasSeenOnboarding, completeOnboarding, weeklyRecapDismissed, dismissWeeklyRecap, getWeeklyCompleted } = useStore();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { percent } = getTodoProgress();
  useConfetti(percent === 100 && todos.length > 0);

  useEffect(() => {
    load();
    setMounted(true);
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [load]);

  // Show weekly recap on Monday
  useEffect(() => {
    if (!isLoaded) return;
    const now = new Date();
    if (now.getDay() === 1) {
      const weekKey = new Date(now.setDate(now.getDate() - now.getDay())).toISOString().slice(0, 10);
      if (weeklyRecapDismissed !== weekKey) {
        setTimeout(() => setShowRecap(true), 2000);
      }
    }
  }, [isLoaded, weeklyRecapDismissed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') document.dispatchEvent(new CustomEvent('app:escape'));
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('app:new-item'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleTabChange = useCallback((id: TabId) => {
    haptic('light');
    setActiveTab(id);
  }, []);

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kerjaan-gue-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Data berhasil di-export!');
  };

  const handleExportPDF = () => {
    const year = prompt('Export laporan tahun berapa?', String(new Date().getFullYear()));
    if (!year) return;
    const selectedYear = parseInt(year);
    if (isNaN(selectedYear)) { toast('Tahun tidak valid', 'error'); return; }
    const content = generatePDFContent(selectedYear);
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(content);
      w.document.close();
      w.print();
    }
    toast(`Laporan ${selectedYear} dibuka`);
  };

  const generatePDFContent = (year: number) => {
    const q = (['Q1', 'Q2', 'Q3', 'Q4'] as const);
    let html = `<html><head><title>Laporan KerjaanGue ${year}</title><style>body{font-family:system-ui;padding:40px;max-width:800px;margin:0 auto}h1{color:#0d3553}h2{color:#135581;margin-top:24px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}th{background:#f5f5f5}tr:nth-child(even){background:#fafafa}</style></head><body>`;
    html += `<h1>📋 Laporan KerjaanGue — ${year}</h1><p>Diekspor: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}</p>`;
    q.forEach(quarter => {
      const logs = workLogs.filter(w => w.quarter === quarter && new Date(w.completedAt).getFullYear() === year);
      if (logs.length > 0) {
        html += `<h2>${quarter} (${logs.length} pekerjaan)</h2><table><tr><th>Judul</th><th>Kategori</th><th>Tanggal</th><th>Deskripsi</th></tr>`;
        logs.forEach(l => { html += `<tr><td>${l.title}</td><td>${l.category}</td><td>${l.completedAt}</td><td>${l.description || '-'}</td></tr>`; });
        html += `</table>`;
      }
    });
    const totalYear = workLogs.filter(w => new Date(w.completedAt).getFullYear() === year).length;
    html += `<hr style="margin-top:32px"><p><strong>Total pekerjaan selesai di ${year}: ${totalYear}</strong></p>`;
    html += `</body></html>`;
    return html;
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const json = ev.target?.result as string;
      try {
        const data = JSON.parse(json);
        const logCount = data.workLogs?.length || 0;
        const todoCount = data.todos?.length || 0;
        if (!logCount && !todoCount) { toast('File tidak berisi data valid', 'error'); return; }
        if (window.confirm(`Import ${logCount} catatan kerja dan ${todoCount} tugas?\nData saat ini akan ditimpa.`)) {
          const success = importData(json);
          if (success) toast('Data berhasil di-import!');
          else toast('Format file tidak valid', 'error');
        }
      } catch { toast('Format file tidak valid', 'error'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const toggleTheme = () => {
    haptic('light');
    document.documentElement.classList.add('transitioning');
    setTheme(theme === 'dark' ? 'light' : 'dark');
    setTimeout(() => document.documentElement.classList.remove('transitioning'), 500);
  };

  if (showSplash) {
    return <AnimatePresence><SplashScreen onFinish={() => setShowSplash(false)} /></AnimatePresence>;
  }

  if (!isLoaded) return null;

  const todosDone = todos.filter(t => t.completed).length;
  const todosActive = todos.length - todosDone;
  const overdue = getOverdueTodos().length;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background" style={{ height: '100dvh' }}>
      {/* Onboarding */}
      {!hasSeenOnboarding && <Onboarding onComplete={completeOnboarding} />}

      {/* Weekly Recap */}
      <AnimatePresence>
        {showRecap && <WeeklyRecap count={getWeeklyCompleted()} onDismiss={() => { setShowRecap(false); dismissWeeklyRecap(); }} />}
      </AnimatePresence>

      {/* Offline indicator */}
      <AnimatePresence>
        {!isOnline && (
          <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-center gap-2 py-2 bg-amber-500 text-white safe-top">
            <WifiOff className="h-3.5 w-3.5" /><span className="text-[11px] font-bold">Kamu sedang offline</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="shrink-0 hero-gradient hero-card safe-top">
        <div className="px-4 pt-4 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[15px] font-extrabold text-white tracking-tight">KerjaanGue</h1>
              <p className="text-[10px] text-white/50 mt-0.5 font-medium">{mounted ? getGreeting() : 'Catatan kerja & to-do list'}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={handleExportPDF} title="Export PDF" aria-label="Export PDF" className="h-8 w-8 rounded-full flex items-center justify-center bg-white/10 border border-white/10 active:scale-90 backdrop-blur-sm">
                <span className="text-[8px] font-bold text-white/70">PDF</span>
              </button>
              <button onClick={handleExport} title="Export JSON" aria-label="Export data" className="h-8 w-8 rounded-full flex items-center justify-center bg-white/10 border border-white/10 active:scale-90 backdrop-blur-sm">
                <Download className="h-3.5 w-3.5 text-white/70" />
              </button>
              <button onClick={() => fileRef.current?.click()} title="Import Data" aria-label="Import data" className="h-8 w-8 rounded-full flex items-center justify-center bg-white/10 border border-white/10 active:scale-90 backdrop-blur-sm">
                <Upload className="h-3.5 w-3.5 text-white/70" />
              </button>
              {mounted && (
                <button onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'} aria-label="Toggle theme" className="h-8 w-8 rounded-full flex items-center justify-center bg-white/10 border border-white/10 active:scale-90 backdrop-blur-sm">
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-white/70" />}
                </button>
              )}
            </div>
          </div>

          {/* Premium Stats */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="relative overflow-hidden rounded-xl p-3 bg-gradient-to-br from-sky-500/20 via-sky-400/10 to-transparent backdrop-blur-sm border border-sky-300/15">
              <div className="absolute -bottom-3 -right-3 h-14 w-14 rounded-full bg-sky-400/10 blur-md" />
              <div className="relative z-10">
                <ClipboardList className="h-4 w-4 text-sky-300/80 mb-1.5" />
                <p className="text-[20px] font-extrabold text-white leading-none">{workLogs.length}</p>
                <p className="text-[8px] text-sky-200/50 font-bold uppercase mt-1">Catatan</p>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-xl p-3 bg-gradient-to-br from-emerald-500/20 via-emerald-400/10 to-transparent backdrop-blur-sm border border-emerald-300/15">
              <div className="absolute -bottom-3 -right-3 h-14 w-14 rounded-full bg-emerald-400/10 blur-md" />
              <div className="relative z-10">
                <CheckSquare className="h-4 w-4 text-emerald-300/80 mb-1.5" />
                <p className="text-[20px] font-extrabold text-white leading-none">{todosDone}<span className="text-[10px] text-white/30 font-semibold">/{todos.length}</span></p>
                <p className="text-[8px] text-emerald-200/50 font-bold uppercase mt-1">Selesai</p>
              </div>
            </div>
            <div className={cn("relative overflow-hidden rounded-xl p-3 backdrop-blur-sm border", overdue > 0 ? "bg-gradient-to-br from-red-500/20 via-red-400/10 to-transparent border-red-300/15" : "bg-gradient-to-br from-amber-500/20 via-amber-400/10 to-transparent border-amber-300/15")}>
              <div className={cn("absolute -bottom-3 -right-3 h-14 w-14 rounded-full blur-md", overdue > 0 ? "bg-red-400/10" : "bg-amber-400/10")} />
              <div className="relative z-10">
                {overdue > 0 ? (<><Zap className="h-4 w-4 text-red-300/80 mb-1.5" /><p className="text-[20px] font-extrabold text-white leading-none">{overdue}</p><p className="text-[8px] text-red-200/50 font-bold uppercase mt-1">Overdue</p></>) : (<><TrendingUp className="h-4 w-4 text-amber-300/80 mb-1.5" /><p className="text-[20px] font-extrabold text-white leading-none">{todosActive}</p><p className="text-[8px] text-amber-200/50 font-bold uppercase mt-1">Aktif</p></>)}
              </div>
            </div>
          </div>
        </div>
        <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
      </header>

      {/* Main */}
      <main className="flex-1 overflow-y-auto no-scrollbar relative -mt-3" style={{ paddingBottom: '74px' }}>
        <div className="bg-background rounded-t-3xl min-h-full">
          <div className="pointer-events-none fixed left-0 right-0 h-6 bg-gradient-to-t from-background to-transparent z-10" style={{ bottom: '68px' }} />
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {activeTab === 'quarterly' && <QuarterlyPage />}
              {activeTab === 'todos' && <TodosPage />}
              {activeTab === 'analytics' && <AnalyticsPage />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
        <div className="mx-auto max-w-lg px-4 pb-1">
          <div className="relative flex items-center justify-around h-[58px] rounded-[20px] glass-nav">
            {tabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              const hasBadge = id === 'todos' && todosActive > 0;
              return (
                <button key={id} onClick={() => handleTabChange(id)} className="relative flex flex-col items-center justify-center w-[64px] h-full z-10 press-scale">
                  {isActive && (<motion.div layoutId="tab-bg" className="absolute inset-x-[4px] inset-y-[8px] rounded-[12px] bg-primary/[0.12] backdrop-blur-sm" transition={{ type: 'spring', stiffness: 400, damping: 28 }} />)}
                  <div className="relative">
                    <Icon className={cn('relative z-10 h-[18px] w-[18px] transition-colors duration-200', isActive ? 'text-primary' : 'text-muted-foreground/40')} strokeWidth={isActive ? 2.2 : 1.5} />
                    {hasBadge && !isActive && (<span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 border-[1.5px] border-white/60 dark:border-black/40" />)}
                  </div>
                  <span className={cn('relative z-10 text-[8px] mt-[2px] transition-colors duration-200', isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground/40')}>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
