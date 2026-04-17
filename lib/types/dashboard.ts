export interface DashboardMetrics {
  totalAssignments: number;
  completedAssignments: number;
  completionRate: number;
}

export interface AssignmentRowItem {
  id: string;
  title: string;
  course: string;
  dueLabel: string;
  status: "pending" | "completed" | "late" | "due-today" | "missing-proof";
}

export interface DashboardData {
  pendingCount: number;
  overdueCount: number;
  dueTodayCount: number;
  dueThisWeekCount: number;
  completedThisWeek: number;
  completedToday: number;
  zeroStreakDays: number;
  upcomingItems: AssignmentRowItem[];
  overdueItems: AssignmentRowItem[];
  recentItems: AssignmentRowItem[];
  nextUrgentTask: {
    id: string;
    title: string;
    course: string;
    dueDate: string;
  } | null;
}
