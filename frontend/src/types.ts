export type Role = 'ADMIN' | 'MANAGER' | 'SITE_MANAGER';
export type ProjectStatus = 'PLANNED' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type Stage = 'DESIGN' | 'MATERIAL_PROCUREMENT' | 'FABRICATION' | 'ASSEMBLY' | 'QUALITY_CHECK' | 'DISPATCH';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type Plan = 'TRIAL' | 'BASIC' | 'PRO';

export const PROJECT_STATUSES: ProjectStatus[] = ['PLANNED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
export const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export const STAGES: Stage[] = ['DESIGN', 'MATERIAL_PROCUREMENT', 'FABRICATION', 'ASSEMBLY', 'QUALITY_CHECK', 'DISPATCH'];
export const TASK_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export const label = (s: string) =>
  s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export interface User { id: number; name: string; email: string; role: Role; active: boolean }
export interface AuthResponse { token: string; user: User; companyName: string }

export interface Project {
  id: number; code: string; name: string; customerName?: string; description?: string;
  status: ProjectStatus; priority: Priority; stage: Stage;
  startDate?: string; dueDate?: string; budget?: number;
  managerId?: number; managerName?: string;
  siteManagerId?: number; siteManagerName?: string; lastReportDate?: string;
  progress: number; totalTasks: number; doneTasks: number; delayed: boolean;
}
export interface ProjectPayload {
  name: string; customerName: string; description: string; priority: Priority; stage: Stage;
  startDate: string | null; dueDate: string | null; budget: number | null; siteManagerId: number | null;
}
export interface Task {
  id: number; projectId: number; title: string; description?: string; status: TaskStatus;
  assigneeId?: number; assigneeName?: string; dueDate?: string;
}
export interface Log {
  id: number; projectId: number; projectName: string; author: string; message: string;
  statusAtTime?: ProjectStatus; createdAt: string;
}
export interface Dashboard {
  totalProjects: number; delayed: number; completed: number; inProgress: number;
  byStatus: Record<string, number>; byStage: Record<string, number>;
  myOpenTasks: number; dueSoon: Project[]; recentUpdates: Log[];
  reportsToday: number; noUpdateToday: Project[];
}
export interface Subscription {
  plan: Plan; trialEndsAt?: string; planExpiresAt?: string; expired: boolean;
  maxUsers: number; maxProjects: number; usedUsers: number; usedProjects: number; priceInr: number;
}

export interface Report {
  id: number; projectId: number; reportDate: string; authorName: string; workDone: string;
  progressPercent: number; workersPresent: number; materialsUsed?: string; issues?: string;
  stage?: Stage; createdAt: string; photos: string[];
}
export interface Notif { id: number; projectId?: number; message: string; seen: boolean; createdAt: string }

export const updateText = (d?: string) => {
  const today = new Date().toLocaleDateString('en-CA');
  if (!d) return 'no report yet';
  return d === today ? 'reported today' : `last report ${d}`;
};

export type AttStatus = 'PRESENT' | 'HALF_DAY' | 'ABSENT';
export interface Worker {
  id: number; name: string; trade?: string; dailyWage: number; active: boolean;
  siteManagerId?: number; siteManagerName?: string;
}
export interface AttRow { workerId: number; name: string; trade?: string; status?: AttStatus | null }
export interface AttSummary {
  workerId: number; name: string; trade?: string; dailyWage: number;
  present: number; half: number; absent: number; wage: number;
}
