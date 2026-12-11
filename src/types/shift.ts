export type NavScreen = 'home' | 'register' | 'list' | 'salary' | 'monthly';

export interface Shift {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isOvernight?: boolean;
  breakMinutes: number;
  hourlyWage: number;
  workplace: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftFormInput {
  date: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  breakMinutes: string;
  hourlyWage: string;
  workplace: string;
}

export interface ShiftFormErrors {
  date?: string;
  startTime?: string;
  endTime?: string;
  breakMinutes?: string;
  hourlyWage?: string;
  workplace?: string;
  general?: string;
}

export type WeeklyStatus = 'safe' | 'warning' | 'exceeded';

export interface WeeklySummary {
  weekKey: string; // Monday YYYY-MM-DD
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label: string;
  totalMinutes: number;
  totalSalary: number;
  shiftCount: number;
  status: WeeklyStatus;
  exceededMinutes: number;
  remainingMinutes: number;
  shifts: Shift[];
}

export interface MonthlySummary {
  monthKey: string; // YYYY-MM
  label: string; // e.g., 2026年12月
  totalMinutes: number;
  totalSalary: number;
  shiftCount: number;
  workDaysCount: number;
  averageHourlyWage: number;
  hasExceededWeek: boolean;
  exceededWeeksCount: number;
  weeks: WeeklySummary[];
  shifts: Shift[];
}

export interface SalaryOptions {
  includeNightPremium: boolean;
  transportMode: 'none' | 'perShift' | 'monthly';
  transportAmount: number;
}
