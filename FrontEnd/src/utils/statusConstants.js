/**
 * Attendance Status Constants & Styling Badges
 */

export const ATTENDANCE_STATUS = {
  ON_TIME: 'On Time',
  LATE: 'Late',
  ABSENT: 'Absent',
  ON_LEAVE: 'On Leave',
  EARLY_LEAVE: 'Early Leave',
  OVERTIME: 'Overtime',
  CHECKED_IN: 'Checked In',
  CHECKED_OUT: 'Checked Out',
};

export const STATUS_COLORS = {
  [ATTENDANCE_STATUS.ON_TIME]: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  [ATTENDANCE_STATUS.LATE]: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  [ATTENDANCE_STATUS.ABSENT]: {
    bg: 'bg-red-50 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
  [ATTENDANCE_STATUS.ON_LEAVE]: {
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  [ATTENDANCE_STATUS.EARLY_LEAVE]: {
    bg: 'bg-orange-50 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
  },
  [ATTENDANCE_STATUS.OVERTIME]: {
    bg: 'bg-purple-50 text-purple-700 border-purple-200',
    dot: 'bg-purple-500',
  },
  [ATTENDANCE_STATUS.CHECKED_IN]: {
    bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-600',
  },
  [ATTENDANCE_STATUS.CHECKED_OUT]: {
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-500',
  },
};
