'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ClipboardList, CheckSquare, Download, Upload, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/haptics';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/Toast';
import { QuarterlyPage } from '@/components/pages/QuarterlyPage';
import { TodosPage } from '@/components/pages/TodosPage';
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
] as const;

export function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>('quarterly');
  const { load, isLoaded, exportData, importData, workLogs, todos } = useStore();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    load();
    setMounted(true);
  }, [load]);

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
        if (!logCount && !todoCount) {
          toast('File tidak berisi data valid', 'error');
          return;
        }
        const confirmed = window.confirm(`Import ${logCount} catatan kerja dan ${todoCount} tugas?\nData saat ini akan ditimpa.`);
        if (confirmed) {
          const success = importData(json);
          if (success) toast('Data berhasil di-import!');
          else toast('Format file tidak valid', 'error');
        }
      } catch {
        toast('Format file tidak valid', 'error');
      }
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

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-2xl btn-gradient animate-pulse flex items-center justify-center">
            <ClipboardList className="h-5 w-5 text-white" />
          </div>
          <p className="text-caption text-muted-foreground/40 font-bold">KerjaanGue</p>
        </div>
      </div>
    );
  }

  const todosDone = todos.filter(t => t.completed).length;
  const todosActive = todos.length - todosDone;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background" style={{ height: '100dvh' }}>
      {/* Hero Header */}
      <header className="shrink-0 hero-gradient hero-card safe-top">
        <div className="px-4 pt-4 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[15px] font-extrabold text-white tracking-tight">KerjaanGue</h1>
              <p className="text-[10px] text-white/50 mt-0.5 font-medium">{mounted ? getGreeting() : 'Catatan kerja & to-do list'}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={handleExport} title="Export Data" aria-label="Export data" className="h-8 w-8 rounded-full flex items-center justify-center bg-white/10 border border-white/10 active:scale-90 backdrop-blur-sm">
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

          {/* Quick Stats */}
          <div className="flex gap-3 mt-3">
            <div className="flex-1 bg-white/8 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/8">
              <p className="text-[9px] text-white/40 font-bold uppercase">Catatan Kerja</p>
              <p className="text-[18px] font-extrabold text-white mt-0.5">{workLogs.length}</p>
            </div>
            <div className="flex-1 bg-white/8 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/8">
              <p className="text-[9px] text-white/40 font-bold uppercase">To Do Selesai</p>
              <p className="text-[18px] font-extrabold text-white mt-0.5">{todosDone}<span className="text-[12px] text-white/40 font-medium">/{todos.length}</span></p>
            </div>
            <div className="flex-1 bg-white/8 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/8">
              <p className="text-[9px] text-white/40 font-bold uppercase">Sisa</p>
              <p className="text-[18px] font-extrabold text-white mt-0.5">{todosActive}<span className="text-[12px] text-white/40 font-medium"> aktif</span></p>
            </div>
          </div>
        </div>
        <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar relative -mt-3" style={{ paddingBottom: '74px' }}>
        <div className="bg-background rounded-t-3xl min-h-full">
          <div className="pointer-events-none fixed left-0 right-0 h-6 bg-gradient-to-t from-background to-transparent z-10" style={{ bottom: '68px' }} />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'quarterly' ? <QuarterlyPage /> : <TodosPage />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Navigation — Glassmorphism */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
        <div className="mx-auto max-w-lg px-4 pb-1">
          <div className="relative flex items-center justify-around h-[58px] rounded-[20px] glass-nav">
            {tabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              const hasBadge = id === 'todos' && todosActive > 0;
              return (
                <button
                  key={id}
                  onClick={() => handleTabChange(id)}
                  className="relative flex flex-col items-center justify-center w-[72px] h-full z-10 press-scale"
                >
                  {isActive && (
                    <motion.div
                      layoutId="tab-bg"
                      className="absolute inset-x-[6px] inset-y-[8px] rounded-[12px] bg-primary/[0.12] backdrop-blur-sm"
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                    />
                  )}
                  <div className="relative">
                    <Icon
                      className={cn(
                        'relative z-10 h-[20px] w-[20px] transition-colors duration-200',
                        isActive ? 'text-primary' : 'text-muted-foreground/40'
                      )}
                      strokeWidth={isActive ? 2.2 : 1.5}
                    />
                    {hasBadge && !isActive && (
                      <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 border-[1.5px] border-white/60 dark:border-black/40" />
                    )}
                  </div>
                  <span className={cn(
                    'relative z-10 text-[9px] mt-[3px] transition-colors duration-200',
                    isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground/40'
                  )}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
