import { create } from 'zustand';
import { generateId } from '@/lib/utils';
import type { WorkLog, Todo, Quarter } from '@/types';

interface AppState {
  workLogs: WorkLog[];
  todos: Todo[];
  isLoaded: boolean;

  load: () => void;
  persist: () => void;

  // WorkLog CRUD
  addWorkLog: (data: Omit<WorkLog, 'id' | 'createdAt'>) => void;
  updateWorkLog: (id: string, data: Partial<WorkLog>) => void;
  deleteWorkLog: (id: string) => void;

  // Todo CRUD
  addTodo: (data: Omit<Todo, 'id' | 'createdAt' | 'completed'>) => void;
  updateTodo: (id: string, data: Partial<Todo>) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;

  // Computed
  getWorkLogsByQuarter: (q: Quarter) => WorkLog[];
  getQuarterCount: (q: Quarter) => number;
  getTodoProgress: () => { total: number; completed: number; percent: number };

  // Backup
  exportData: () => string;
  importData: (json: string) => boolean;
}

const STORAGE_KEY = 'todo-quarterly-data';

export const useStore = create<AppState>((set, get) => ({
  workLogs: [],
  todos: [],
  isLoaded: false,

  load: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        set({ workLogs: data.workLogs || [], todos: data.todos || [], isLoaded: true });
      } else {
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },

  persist: () => {
    const { workLogs, todos } = get();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ workLogs, todos }));
  },

  addWorkLog: (data) => {
    const log: WorkLog = { ...data, id: generateId(), createdAt: new Date().toISOString() };
    set((s) => ({ workLogs: [log, ...s.workLogs] }));
    get().persist();
  },

  updateWorkLog: (id, data) => {
    set((s) => ({ workLogs: s.workLogs.map((w) => (w.id === id ? { ...w, ...data } : w)) }));
    get().persist();
  },

  deleteWorkLog: (id) => {
    set((s) => ({ workLogs: s.workLogs.filter((w) => w.id !== id) }));
    get().persist();
  },

  addTodo: (data) => {
    const todo: Todo = { ...data, id: generateId(), completed: false, createdAt: new Date().toISOString() };
    set((s) => ({ todos: [todo, ...s.todos] }));
    get().persist();
  },

  updateTodo: (id, data) => {
    set((s) => ({ todos: s.todos.map((t) => (t.id === id ? { ...t, ...data } : t)) }));
    get().persist();
  },

  toggleTodo: (id) => {
    set((s) => ({ todos: s.todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) }));
    get().persist();
  },

  deleteTodo: (id) => {
    set((s) => ({ todos: s.todos.filter((t) => t.id !== id) }));
    get().persist();
  },

  getWorkLogsByQuarter: (q) => get().workLogs
    .filter((w) => w.quarter === q)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()),

  getQuarterCount: (q) => get().workLogs.filter((w) => w.quarter === q).length,

  getTodoProgress: () => {
    const { todos } = get();
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    return { total, completed, percent: total ? Math.round((completed / total) * 100) : 0 };
  },

  exportData: () => {
    const { workLogs, todos } = get();
    return JSON.stringify({ workLogs, todos, exportedAt: new Date().toISOString() }, null, 2);
  },

  importData: (json) => {
    try {
      const data = JSON.parse(json);
      if (data.workLogs && data.todos) {
        set({ workLogs: data.workLogs, todos: data.todos });
        get().persist();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },
}));
