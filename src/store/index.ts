import { create } from 'zustand';
import { generateId } from '@/lib/utils';
import { saveToIndexedDB, loadFromIndexedDB } from '@/lib/db';
import type { WorkLog, Todo, Quarter, Subtask, RecurringType } from '@/types';

interface UndoItem {
  type: 'worklog' | 'todo';
  data: WorkLog | Todo;
}

interface AppState {
  workLogs: WorkLog[];
  todos: Todo[];
  customTags: string[];
  isLoaded: boolean;
  lastDeleted: UndoItem | null;
  lastBatchDeleted: UndoItem[] | null;
  hasSeenOnboarding: boolean;
  weeklyRecapDismissed: string | null;

  load: () => void;
  persist: () => void;

  addWorkLog: (data: Omit<WorkLog, 'id' | 'createdAt'>) => void;
  updateWorkLog: (id: string, data: Partial<WorkLog>) => void;
  deleteWorkLog: (id: string) => void;

  addTodo: (data: Omit<Todo, 'id' | 'createdAt' | 'completed'>) => void;
  updateTodo: (id: string, data: Partial<Todo>) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  reorderTodos: (ids: string[]) => void;

  // Subtasks
  addSubtask: (todoId: string, title: string) => void;
  toggleSubtask: (todoId: string, subtaskId: string) => void;
  deleteSubtask: (todoId: string, subtaskId: string) => void;

  // Tags
  addCustomTag: (tag: string) => void;
  removeCustomTag: (tag: string) => void;

  // Batch
  batchDeleteTodos: (ids: string[]) => void;
  batchCompleteTodos: (ids: string[]) => void;
  batchDeleteWorkLogs: (ids: string[]) => void;

  // Undo
  undoDelete: () => boolean;

  // Onboarding
  completeOnboarding: () => void;
  dismissWeeklyRecap: () => void;

  // Computed
  getWorkLogsByQuarter: (q: Quarter) => WorkLog[];
  getQuarterCount: (q: Quarter) => number;
  getTodoProgress: () => { total: number; completed: number; percent: number };
  getOverdueTodos: () => Todo[];
  getWeeklyCompleted: () => number;
  getStreak: () => number;

  // Internal
  checkRecurring: () => void;

  // Backup
  exportData: () => string;
  importData: (json: string) => boolean;
}

export const useStore = create<AppState>((set, get) => ({
  workLogs: [],
  todos: [],
  customTags: [],
  isLoaded: false,
  lastDeleted: null,
  lastBatchDeleted: null,
  hasSeenOnboarding: false,
  weeklyRecapDismissed: null,

  load: () => {
    loadFromIndexedDB().then(data => {
      if (data) {
        set({
          workLogs: data.workLogs || [],
          todos: data.todos || [],
          isLoaded: true,
          hasSeenOnboarding: localStorage.getItem('kg-onboarding') === 'done',
          weeklyRecapDismissed: localStorage.getItem('kg-recap-dismissed'),
          customTags: JSON.parse(localStorage.getItem('kg-custom-tags') || '[]'),
        });
        // Check recurring tasks
        get().checkRecurring();
      } else {
        set({ isLoaded: true });
      }
    }).catch(() => set({ isLoaded: true }));
  },

  persist: () => {
    const { workLogs, todos } = get();
    saveToIndexedDB(workLogs, todos);
    // Keep localStorage as backup
    localStorage.setItem('todo-quarterly-data', JSON.stringify({ workLogs, todos }));
  },

  checkRecurring: () => {
    const { todos } = get();
    const today = new Date().toISOString().slice(0, 10);
    const newTodos: Todo[] = [];

    todos.forEach(t => {
      if (t.completed && t.recurring) {
        const completedDate = t.createdAt.slice(0, 10);
        let shouldCreate = false;
        if (t.recurring === 'daily' && completedDate < today) shouldCreate = true;
        if (t.recurring === 'weekly') {
          const diff = (new Date(today).getTime() - new Date(completedDate).getTime()) / 86400000;
          if (diff >= 7) shouldCreate = true;
        }
        if (t.recurring === 'monthly') {
          const d1 = new Date(completedDate);
          const d2 = new Date(today);
          if (d2.getMonth() !== d1.getMonth() || d2.getFullYear() !== d1.getFullYear()) shouldCreate = true;
        }
        if (shouldCreate) {
          const existing = todos.find(x => !x.completed && x.title === t.title && x.recurring === t.recurring);
          if (!existing) {
            newTodos.push({
              id: generateId(),
              title: t.title,
              description: t.description,
              category: t.category,
              priority: t.priority,
              completed: false,
              recurring: t.recurring,
              tags: t.tags,
              createdAt: new Date().toISOString(),
            });
          }
        }
      }
    });

    if (newTodos.length > 0) {
      set(s => ({ todos: [...newTodos, ...s.todos] }));
      get().persist();
    }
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
    const item = get().workLogs.find(w => w.id === id);
    if (item) set({ lastDeleted: { type: 'worklog', data: item }, lastBatchDeleted: null });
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
    const item = get().todos.find(t => t.id === id);
    if (item) set({ lastDeleted: { type: 'todo', data: item }, lastBatchDeleted: null });
    set((s) => ({ todos: s.todos.filter((t) => t.id !== id) }));
    get().persist();
  },

  reorderTodos: (ids) => {
    set((s) => {
      const map = new Map(s.todos.map(t => [t.id, t]));
      const reordered = ids.map(id => map.get(id)).filter(Boolean) as Todo[];
      const rest = s.todos.filter(t => !ids.includes(t.id));
      return { todos: [...reordered, ...rest] };
    });
    get().persist();
  },

  addSubtask: (todoId, title) => {
    const subtask: Subtask = { id: generateId(), title, completed: false };
    set((s) => ({
      todos: s.todos.map(t => t.id === todoId ? { ...t, subtasks: [...(t.subtasks || []), subtask] } : t)
    }));
    get().persist();
  },

  toggleSubtask: (todoId, subtaskId) => {
    set((s) => ({
      todos: s.todos.map(t => t.id === todoId ? {
        ...t,
        subtasks: (t.subtasks || []).map(st => st.id === subtaskId ? { ...st, completed: !st.completed } : st)
      } : t)
    }));
    get().persist();
  },

  deleteSubtask: (todoId, subtaskId) => {
    set((s) => ({
      todos: s.todos.map(t => t.id === todoId ? {
        ...t,
        subtasks: (t.subtasks || []).filter(st => st.id !== subtaskId)
      } : t)
    }));
    get().persist();
  },

  addCustomTag: (tag) => {
    const tags = [...get().customTags, tag];
    set({ customTags: tags });
    localStorage.setItem('kg-custom-tags', JSON.stringify(tags));
  },

  removeCustomTag: (tag) => {
    const tags = get().customTags.filter(t => t !== tag);
    set({ customTags: tags });
    localStorage.setItem('kg-custom-tags', JSON.stringify(tags));
  },

  batchDeleteTodos: (ids) => {
    const items = get().todos.filter(t => ids.includes(t.id));
    set({ lastBatchDeleted: items.map(d => ({ type: 'todo' as const, data: d })), lastDeleted: null });
    set((s) => ({ todos: s.todos.filter((t) => !ids.includes(t.id)) }));
    get().persist();
  },

  batchCompleteTodos: (ids) => {
    set((s) => ({ todos: s.todos.map((t) => ids.includes(t.id) ? { ...t, completed: true } : t) }));
    get().persist();
  },

  batchDeleteWorkLogs: (ids) => {
    const items = get().workLogs.filter(w => ids.includes(w.id));
    set({ lastBatchDeleted: items.map(d => ({ type: 'worklog' as const, data: d })), lastDeleted: null });
    set((s) => ({ workLogs: s.workLogs.filter((w) => !ids.includes(w.id)) }));
    get().persist();
  },

  undoDelete: () => {
    const { lastDeleted, lastBatchDeleted } = get();
    if (lastBatchDeleted && lastBatchDeleted.length > 0) {
      const todosToRestore = lastBatchDeleted.filter(i => i.type === 'todo').map(i => i.data as Todo);
      const logsToRestore = lastBatchDeleted.filter(i => i.type === 'worklog').map(i => i.data as WorkLog);
      set((s) => ({
        todos: [...todosToRestore, ...s.todos],
        workLogs: [...logsToRestore, ...s.workLogs],
        lastBatchDeleted: null,
      }));
      get().persist();
      return true;
    }
    if (lastDeleted) {
      if (lastDeleted.type === 'todo') {
        set((s) => ({ todos: [lastDeleted.data as Todo, ...s.todos], lastDeleted: null }));
      } else {
        set((s) => ({ workLogs: [lastDeleted.data as WorkLog, ...s.workLogs], lastDeleted: null }));
      }
      get().persist();
      return true;
    }
    return false;
  },

  completeOnboarding: () => {
    set({ hasSeenOnboarding: true });
    localStorage.setItem('kg-onboarding', 'done');
  },

  dismissWeeklyRecap: () => {
    const week = getWeekKey();
    set({ weeklyRecapDismissed: week });
    localStorage.setItem('kg-recap-dismissed', week);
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

  getOverdueTodos: () => {
    const today = new Date().toISOString().slice(0, 10);
    return get().todos.filter(t => !t.completed && t.dueDate && t.dueDate < today);
  },

  getWeeklyCompleted: () => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const { todos, workLogs } = get();
    const todosThisWeek = todos.filter(t => t.completed && new Date(t.createdAt) >= startOfWeek).length;
    const logsThisWeek = workLogs.filter(w => new Date(w.createdAt) >= startOfWeek).length;
    return todosThisWeek + logsThisWeek;
  },

  getStreak: () => {
    const { todos } = get();
    const completed = todos.filter(t => t.completed).map(t => t.createdAt.slice(0, 10));
    if (completed.length === 0) return 0;
    const uniqueDays = Array.from(new Set(completed)).sort().reverse();
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < uniqueDays.length; i++) {
      const expected = new Date(today);
      expected.setDate(today.getDate() - i);
      if (uniqueDays[i] === expected.toISOString().slice(0, 10)) streak++;
      else break;
    }
    return streak;
  },

  exportData: () => {
    const { workLogs, todos, customTags } = get();
    return JSON.stringify({ workLogs, todos, customTags, exportedAt: new Date().toISOString() }, null, 2);
  },

  importData: (json) => {
    try {
      const data = JSON.parse(json);
      if (data.workLogs && data.todos) {
        set({ workLogs: data.workLogs, todos: data.todos, customTags: data.customTags || [] });
        get().persist();
        if (data.customTags) localStorage.setItem('kg-custom-tags', JSON.stringify(data.customTags));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },
}));

function getWeekKey(): string {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  return start.toISOString().slice(0, 10);
}
