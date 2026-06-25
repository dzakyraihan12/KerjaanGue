export type Priority = 'high' | 'medium' | 'low';
export type Category = 'pekerjaan' | 'pribadi' | 'finansial' | 'belajar';
export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';
export type TabId = 'quarterly' | 'todos';

// Catatan pekerjaan yang SUDAH diselesaikan per triwulan
export interface WorkLog {
  id: string;
  title: string;
  description: string;
  category: Category;
  quarter: Quarter;
  completedAt: string; // tanggal selesai
  createdAt: string;
}

// To Do List — tugas yang MAU dikerjakan (tidak per triwulan)
export interface Todo {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  completed: boolean;
  createdAt: string;
}
