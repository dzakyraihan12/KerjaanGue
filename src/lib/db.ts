import { openDB, IDBPDatabase } from 'idb';
import type { WorkLog, Todo } from '@/types';

const DB_NAME = 'kerjaan-gue-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('data')) {
          db.createObjectStore('data');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveToIndexedDB(workLogs: WorkLog[], todos: Todo[]): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction('data', 'readwrite');
    await tx.store.put({ workLogs, todos }, 'app-state');
    await tx.done;
  } catch {
    // Fallback: save to localStorage
    localStorage.setItem('todo-quarterly-data', JSON.stringify({ workLogs, todos }));
  }
}

export async function loadFromIndexedDB(): Promise<{ workLogs: WorkLog[]; todos: Todo[] } | null> {
  try {
    const db = await getDB();
    const data = await db.get('data', 'app-state');
    if (data) return data;
    // Migrate from localStorage if exists
    const raw = localStorage.getItem('todo-quarterly-data');
    if (raw) {
      const parsed = JSON.parse(raw);
      await saveToIndexedDB(parsed.workLogs || [], parsed.todos || []);
      return parsed;
    }
    return null;
  } catch {
    // Fallback to localStorage
    const raw = localStorage.getItem('todo-quarterly-data');
    if (raw) return JSON.parse(raw);
    return null;
  }
}
