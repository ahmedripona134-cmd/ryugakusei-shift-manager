import {
  MonthlySummary,
  SalaryOptions,
  Shift,
  ShiftFormErrors,
  ShiftFormInput,
  WeeklyStatus,
  WeeklySummary,
} from '../types/shift';

export const WEEKLY_LIMIT_HOURS = 28;
export const WEEKLY_LIMIT_MINUTES = WEEKLY_LIMIT_HOURS * 60; // 1680
export const WEEKLY_WARNING_MINUTES = 24 * 60; // 1440

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'] as const;

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateStr(): string {
  return formatLocalDate(new Date());
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateJapanese(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const date = parseLocalDate(dateStr);
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = WEEKDAYS_JA[date.getDay()];
  return `${y}年${m}月${d}日(${w})`;
}

export function formatShortDateJapanese(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const date = parseLocalDate(dateStr);
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = WEEKDAYS_JA[date.getDay()];
  return `${m}/${d}(${w})`;
}

export function formatMonthJapanese(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  return `${y}年${m}月`;
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return NaN;
  const [h, m] = timeStr.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return NaN;
  return h * 60 + m;
}

export function getShiftSpanMinutes(
  startTime: string,
  endTime: string,
  isOvernight = false
): number {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  if (isOvernight) {
    return end + 24 * 60 - start;
  }
  return end - start;
}

export function getShiftWorkMinutes(shift: Pick<Shift, 'startTime' | 'endTime' | 'isOvernight' | 'breakMinutes'>): number {
  const span = getShiftSpanMinutes(shift.startTime, shift.endTime, Boolean(shift.isOvernight));
  return Math.max(0, span - shift.breakMinutes);
}

export function getShiftBaseSalary(shift: Pick<Shift, 'startTime' | 'endTime' | 'isOvernight' | 'breakMinutes' | 'hourlyWage'>): number {
  const workMinutes = getShiftWorkMinutes(shift);
  return Math.round((workMinutes * shift.hourlyWage) / 60);
}

function overlapMinutes(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

export function getShiftNightMinutes(shift: Pick<Shift, 'startTime' | 'endTime' | 'isOvernight' | 'breakMinutes'>): number {
  const start = parseTimeToMinutes(shift.startTime);
  const rawEnd = parseTimeToMinutes(shift.endTime);
  if (Number.isNaN(start) || Number.isNaN(rawEnd)) return 0;
  const end = shift.isOvernight ? rawEnd + 24 * 60 : rawEnd;
  if (end <= start) return 0;

  // Late-night windows under Japanese labor law: 00:00-05:00 and 22:00-29:00 (next day 05:00)
  const rawNight =
    overlapMinutes(start, end, 0, 5 * 60) +
    overlapMinutes(start, end, 22 * 60, 29 * 60);

  const totalSpan = end - start;
  const daySpan = totalSpan - rawNight;
  // Deduct break from daytime hours first, then remaining from night hours
  const remainingBreakForNight = Math.max(0, shift.breakMinutes - daySpan);
  return Math.max(0, rawNight - remainingBreakForNight);
}

export function getShiftNightPremium(shift: Pick<Shift, 'startTime' | 'endTime' | 'isOvernight' | 'breakMinutes' | 'hourlyWage'>): number {
  const nightMinutes = getShiftNightMinutes(shift);
  return Math.round((nightMinutes * shift.hourlyWage * 0.25) / 60);
}

export function formatMinutesToHoursText(minutes: number): string {
  const abs = Math.max(0, Math.round(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${h}時間${String(m).padStart(2, '0')}分`;
}

export function formatMinutesDecimalHours(minutes: number): string {
  return (minutes / 60).toFixed(2);
}

export function formatCurrencyJPY(amount: number): string {
  return `¥${Math.round(amount).toLocaleString('ja-JP')}`;
}

/**
 * Returns Monday YYYY-MM-DD for the calendar week containing dateStr
 */
export function getWeekStartKey(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  const day = date.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diffToMonday);
  return formatLocalDate(monday);
}

export function getWeekEndDate(weekStartKey: string): string {
  const monday = parseLocalDate(weekStartKey);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return formatLocalDate(sunday);
}

export function getWeeklyStatus(totalMinutes: number): WeeklyStatus {
  if (totalMinutes > WEEKLY_LIMIT_MINUTES) return 'exceeded';
  if (totalMinutes >= WEEKLY_WARNING_MINUTES) return 'warning';
  return 'safe';
}

export function getWeeklyStatusLabel(status: WeeklyStatus): string {
  switch (status) {
    case 'exceeded':
      return '28時間超過・警告';
    case 'warning':
      return '上限間近';
    case 'safe':
      return '規定内';
  }
}

export function computeWeeklySummaries(shifts: Shift[]): WeeklySummary[] {
  const map = new Map<string, Shift[]>();

  for (const shift of shifts) {
    const key = getWeekStartKey(shift.date);
    const list = map.get(key) ?? [];
    list.push(shift);
    map.set(key, list);
  }

  const summaries: WeeklySummary[] = [];

  for (const [weekKey, weekShifts] of map.entries()) {
    const endDate = getWeekEndDate(weekKey);
    const sortedShifts = [...weekShifts].sort((a, b) =>
      a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
    );
    const totalMinutes = sortedShifts.reduce((acc, s) => acc + getShiftWorkMinutes(s), 0);
    const totalSalary = sortedShifts.reduce((acc, s) => acc + getShiftBaseSalary(s), 0);
    const status = getWeeklyStatus(totalMinutes);
    const exceededMinutes = Math.max(0, totalMinutes - WEEKLY_LIMIT_MINUTES);
    const remainingMinutes = Math.max(0, WEEKLY_LIMIT_MINUTES - totalMinutes);

    summaries.push({
      weekKey,
      startDate: weekKey,
      endDate,
      label: `${formatShortDateJapanese(weekKey)} 〜 ${formatShortDateJapanese(endDate)}`,
      totalMinutes,
      totalSalary,
      shiftCount: sortedShifts.length,
      status,
      exceededMinutes,
      remainingMinutes,
      shifts: sortedShifts,
    });
  }

  return summaries.sort((a, b) => b.weekKey.localeCompare(a.weekKey));
}

export function getWeeksOverlappingMonth(monthKey: string, allShifts: Shift[]): WeeklySummary[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const lastDay = new Date(y, m, 0);

  const firstWeekKey = getWeekStartKey(formatLocalDate(firstDay));
  const lastWeekKey = getWeekStartKey(formatLocalDate(lastDay));

  const allWeekly = computeWeeklySummaries(allShifts);
  const weeklyMap = new Map(allWeekly.map((w) => [w.weekKey, w]));

  const result: WeeklySummary[] = [];
  let cursor = parseLocalDate(firstWeekKey);
  const endCursor = parseLocalDate(lastWeekKey);

  while (cursor.getTime() <= endCursor.getTime()) {
    const key = formatLocalDate(cursor);
    const existing = weeklyMap.get(key);
    if (existing) {
      result.push(existing);
    } else {
      const endDate = getWeekEndDate(key);
      result.push({
        weekKey: key,
        startDate: key,
        endDate,
        label: `${formatShortDateJapanese(key)} 〜 ${formatShortDateJapanese(endDate)}`,
        totalMinutes: 0,
        totalSalary: 0,
        shiftCount: 0,
        status: 'safe',
        exceededMinutes: 0,
        remainingMinutes: WEEKLY_LIMIT_MINUTES,
        shifts: [],
      });
    }
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7);
  }

  return result;
}

export function computeMonthlySummaries(shifts: Shift[]): MonthlySummary[] {
  const monthMap = new Map<string, Shift[]>();

  for (const shift of shifts) {
    const monthKey = shift.date.slice(0, 7);
    const list = monthMap.get(monthKey) ?? [];
    list.push(shift);
    monthMap.set(monthKey, list);
  }

  const summaries: MonthlySummary[] = [];

  for (const [monthKey, monthShifts] of monthMap.entries()) {
    const sortedShifts = [...monthShifts].sort((a, b) =>
      a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
    );
    const totalMinutes = sortedShifts.reduce((acc, s) => acc + getShiftWorkMinutes(s), 0);
    const totalSalary = sortedShifts.reduce((acc, s) => acc + getShiftBaseSalary(s), 0);
    const workDaysCount = new Set(sortedShifts.map((s) => s.date)).size;
    const averageHourlyWage =
      totalMinutes > 0 ? Math.round((totalSalary / totalMinutes) * 60) : 0;

    const weeks = getWeeksOverlappingMonth(monthKey, shifts);
    const exceededWeeksCount = weeks.filter((w) => w.status === 'exceeded').length;

    summaries.push({
      monthKey,
      label: formatMonthJapanese(monthKey),
      totalMinutes,
      totalSalary,
      shiftCount: sortedShifts.length,
      workDaysCount,
      averageHourlyWage,
      hasExceededWeek: exceededWeeksCount > 0,
      exceededWeeksCount,
      weeks,
      shifts: sortedShifts,
    });
  }

  return summaries.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export function computeMonthlySummaryForKey(monthKey: string, allShifts: Shift[]): MonthlySummary {
  const monthShifts = allShifts
    .filter((s) => s.date.startsWith(monthKey))
    .sort((a, b) =>
      a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
    );

  const totalMinutes = monthShifts.reduce((acc, s) => acc + getShiftWorkMinutes(s), 0);
  const totalSalary = monthShifts.reduce((acc, s) => acc + getShiftBaseSalary(s), 0);
  const workDaysCount = new Set(monthShifts.map((s) => s.date)).size;
  const averageHourlyWage =
    totalMinutes > 0 ? Math.round((totalSalary / totalMinutes) * 60) : 0;

  const weeks = getWeeksOverlappingMonth(monthKey, allShifts);
  const exceededWeeksCount = weeks.filter((w) => w.status === 'exceeded').length;

  return {
    monthKey,
    label: formatMonthJapanese(monthKey),
    totalMinutes,
    totalSalary,
    shiftCount: monthShifts.length,
    workDaysCount,
    averageHourlyWage,
    hasExceededWeek: exceededWeeksCount > 0,
    exceededWeeksCount,
    weeks,
    shifts: monthShifts,
  };
}

export function calculateSalaryBreakdown(shifts: Shift[], options: SalaryOptions) {
  const totalMinutes = shifts.reduce((acc, s) => acc + getShiftWorkMinutes(s), 0);
  const baseSalary = shifts.reduce((acc, s) => acc + getShiftBaseSalary(s), 0);
  const nightMinutes = shifts.reduce((acc, s) => acc + getShiftNightMinutes(s), 0);
  const nightPremium = options.includeNightPremium
    ? shifts.reduce((acc, s) => acc + getShiftNightPremium(s), 0)
    : 0;

  let transportTotal = 0;
  if (shifts.length > 0) {
    if (options.transportMode === 'perShift') {
      transportTotal = Math.max(0, options.transportAmount) * shifts.length;
    } else if (options.transportMode === 'monthly') {
      transportTotal = Math.max(0, options.transportAmount);
    }
  }

  const grandTotal = baseSalary + nightPremium + transportTotal;

  return {
    totalMinutes,
    baseSalary,
    nightMinutes,
    nightPremium,
    transportTotal,
    grandTotal,
  };
}

export function validateShiftInput(input: ShiftFormInput): ShiftFormErrors {
  const errors: ShiftFormErrors = {};

  // Date validation
  if (!input.date.trim()) {
    errors.date = '勤務日を選択してください。';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = '勤務日の形式が正しくありません（例: 2026-12-10）。';
  } else {
    const [y, m, d] = input.date.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (
      parsed.getFullYear() !== y ||
      parsed.getMonth() !== m - 1 ||
      parsed.getDate() !== d
    ) {
      errors.date = '存在しない日付が指定されています。';
    }
  }

  // Start & end time validation
  const startMin = parseTimeToMinutes(input.startTime);
  const endMin = parseTimeToMinutes(input.endTime);

  if (!input.startTime.trim() || Number.isNaN(startMin)) {
    errors.startTime = '開始時間を入力してください。';
  }

  if (!input.endTime.trim() || Number.isNaN(endMin)) {
    errors.endTime = '終了時間を入力してください。';
  }

  let spanMinutes = 0;
  if (!Number.isNaN(startMin) && !Number.isNaN(endMin)) {
    if (!input.isOvernight) {
      if (endMin <= startMin) {
        errors.endTime =
          '終了時間は開始時間より後の時刻を入力してください（日付をまたぐ場合は「翌日までの勤務」にチェックを入れてください）。';
      } else {
        spanMinutes = endMin - startMin;
      }
    } else {
      if (endMin >= startMin) {
        errors.endTime =
          '翌日までの勤務を有効にする場合、終了時間は開始時間より前の時刻（例: 22:00〜05:00）を入力してください。';
      } else {
        spanMinutes = endMin + 24 * 60 - startMin;
      }
    }
  }

  // Break minutes validation
  if (input.breakMinutes.trim() === '') {
    errors.breakMinutes = '休憩時間を入力してください（休憩がない場合は 0 を入力）。';
  } else {
    const breakNum = Number(input.breakMinutes);
    if (!Number.isFinite(breakNum) || !Number.isInteger(breakNum)) {
      errors.breakMinutes = '休憩時間は整数の「分」で入力してください。';
    } else if (breakNum < 0) {
      errors.breakMinutes = '休憩時間は0分以上で入力してください。';
    } else if (breakNum > 600) {
      errors.breakMinutes = '休憩時間は600分以下で入力してください。';
    } else if (spanMinutes > 0 && breakNum >= spanMinutes) {
      errors.breakMinutes =
        '休憩時間が勤務時間以上になっています。勤務時間より短い分数を入力してください。';
    }
  }

  // Hourly wage validation
  if (input.hourlyWage.trim() === '') {
    errors.hourlyWage = '時給を入力してください。';
  } else {
    const wageNum = Number(input.hourlyWage);
    if (!Number.isFinite(wageNum) || !Number.isInteger(wageNum)) {
      errors.hourlyWage = '時給は整数の金額（円）で入力してください。';
    } else if (wageNum < 1) {
      errors.hourlyWage = '時給は1円以上で入力してください。';
    } else if (wageNum > 50000) {
      errors.hourlyWage = '時給は50,000円以下で入力してください。';
    }
  }

  // Workplace validation
  if (input.workplace.trim().length > 40) {
    errors.workplace = '勤務先・メモは40文字以内で入力してください。';
  }

  return errors;
}
