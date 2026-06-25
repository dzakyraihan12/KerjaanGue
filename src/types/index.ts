export type Priority = 'high' | 'medium' | 'low';
export type Category = 'pekerjaan' | 'pribadi' | 'finansial' | 'belajar';
export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';
export type TabId = 'quarterly' | 'todos' | 'analytics';
export type RecurringType = 'daily' | 'weekly' | 'monthly' | null;

export interface WorkLog {
  id: string;
  title: string;
  description: string;
  category: Category;
  quarter: Quarter;
  completedAt: string;
  createdAt: string;
  tags?: string[];
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Todo {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  completed: boolean;
  dueDate?: string;
  subtasks?: Subtask[];
  tags?: string[];
  recurring?: RecurringType;
  order?: number;
  createdAt: string;
}
