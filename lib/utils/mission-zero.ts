type AssignmentLike = {
  due_at: string;
  submitted_at: string | null;
  status?: "pending" | "needs_proof" | "submitted" | "overdue";
};

type BacklogKpiInput = {
  assignments: AssignmentLike[];
  zeroModeStreak: number;
};

export type UploadLike = {
  assignmentId?: string;
  assignment_id?: string;
  version?: number | null;
  fileName?: string | null;
  file_name?: string | null;
};

export function isLateAssignment(assignment: AssignmentLike) {
  if (assignment.submitted_at) {
    return new Date(assignment.submitted_at).getTime() > new Date(assignment.due_at).getTime();
  }

  return new Date(assignment.due_at).getTime() < Date.now();
}

export function getDaysEarly(dueAt: string, submittedAt: string | null) {
  if (!submittedAt) return null;

  const dueDate = new Date(dueAt);
  const submittedDate = new Date(submittedAt);
  const diffMs = dueDate.getTime() - submittedDate.getTime();

  if (diffMs <= 0) return 0;

  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function getAverageDaysEarly(
  assignments: Array<{ due_at: string; submitted_at: string | null }>,
) {
  const values = assignments
    .map((assignment) => getDaysEarly(assignment.due_at, assignment.submitted_at))
    .filter((value): value is number => value !== null);

  if (values.length === 0) return null;

  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

export function computeBacklogKpis({ assignments, zeroModeStreak }: BacklogKpiInput) {
  const submittedCount = assignments.filter((assignment) => assignment.submitted_at !== null).length;
  const overdueCount = assignments.filter((assignment) => isLateAssignment(assignment) && assignment.submitted_at === null).length;
  const pendingAssignments = assignments.filter((assignment) => assignment.submitted_at === null);
  const pendingCount = pendingAssignments.length;
  const dueTodayCount = pendingAssignments.filter((assignment) => isDueToday(assignment.due_at)).length;
  const totalCount = assignments.length;
  const completionRate = totalCount > 0 ? Math.round((submittedCount / totalCount) * 100) : 0;

  return {
    completionRate,
    dueTodayCount,
    overdueCount,
    pendingCount,
    streak: zeroModeStreak,
    submittedCount,
    totalCount,
  };
}

export function getZeroStateSummary<T extends AssignmentLike>(assignments: T[]) {
  const pendingAssignments = assignments.filter((assignment) => assignment.submitted_at === null);

  return {
    isZero: pendingAssignments.length === 0,
    pendingAssignments,
  };
}

export function getNextVersionNumber(versions: number[]) {
  return versions.length === 0 ? 1 : Math.max(...versions) + 1;
}

export function getNextVersionNumberFromLabels(labels: string[]) {
  const versions = labels
    .map((label) => {
      const match = label.match(/-v(\d+)$/);
      return match ? Number.parseInt(match[1], 10) : null;
    })
    .filter((value): value is number => value !== null);

  return getNextVersionNumber(versions);
}

export function formatVersionLabel(version: number, prefix: string) {
  return `${prefix}-v${version}`;
}

export function getNextUploadVersionForAssignment(assignmentId: string, uploads: UploadLike[]) {
  const versions = uploads
    .filter((upload) => (upload.assignmentId ?? upload.assignment_id) === assignmentId)
    .map((upload) => upload.version)
    .filter((value): value is number => typeof value === "number");

  return getNextVersionNumber(versions);
}

function isDueToday(iso: string) {
  const date = new Date(iso);
  const now = new Date();

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}
