import { SalaryOptions, Shift } from '../types/shift';
import { formatLocalDate, getWeekStartKey, parseLocalDate } from './calculations';

const SHIFTS_STORAGE_KEY = 'ryugakusei_shifts_v1';
const INIT_FLAG_KEY = 'ryugakusei_initialized_v1';
const LAST_WAGE_KEY = 'ryugakusei_last_wage_v1';
const SALARY_OPTIONS_KEY = 'ryugakusei_salary_options_v1';

function addDays(dateStr: string, offset: number): string {
  const d = parseLocalDate(dateStr);
  return formatLocalDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset));
}

export function createSampleShifts(): Shift[] {
  const today = formatLocalDate(new Date());
  const thisMonday = getWeekStartKey(today);
  const lastMonday = addDays(thisMonday, -7);
  const twoWeeksAgoMonday = addDays(thisMonday, -14);
  const nowIso = new Date().toISOString();

  const samples: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>[] = [
    // Current week: ~21.5h (safe / approaching)
    {
      date: thisMonday,
      startTime: '17:00',
      endTime: '22:00',
      isOvernight: false,
      breakMinutes: 0,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(thisMonday, 2),
      startTime: '17:00',
      endTime: '22:30',
      isOvernight: false,
      breakMinutes: 30,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(thisMonday, 4),
      startTime: '10:00',
      endTime: '17:30',
      isOvernight: false,
      breakMinutes: 45,
      hourlyWage: 1200,
      workplace: 'コンビニ新宿店',
    },
    {
      date: addDays(thisMonday, 5),
      startTime: '09:00',
      endTime: '15:00',
      isOvernight: false,
      breakMinutes: 45,
      hourlyWage: 1200,
      workplace: 'コンビニ新宿店',
    },
    // Last week: 29.5h (intentionally exceeds 28h to demonstrate weekly warning)
    {
      date: lastMonday,
      startTime: '17:00',
      endTime: '22:00',
      isOvernight: false,
      breakMinutes: 0,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(lastMonday, 1),
      startTime: '17:00',
      endTime: '22:00',
      isOvernight: false,
      breakMinutes: 0,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(lastMonday, 3),
      startTime: '17:00',
      endTime: '22:30',
      isOvernight: false,
      breakMinutes: 30,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(lastMonday, 5),
      startTime: '09:00',
      endTime: '18:00',
      isOvernight: false,
      breakMinutes: 60,
      hourlyWage: 1200,
      workplace: 'コンビニ新宿店',
    },
    {
      date: addDays(lastMonday, 6),
      startTime: '10:00',
      endTime: '17:30',
      isOvernight: false,
      breakMinutes: 60,
      hourlyWage: 1200,
      workplace: 'コンビニ新宿店',
    },
    // Two weeks ago: ~16h (safe)
    {
      date: addDays(twoWeeksAgoMonday, 1),
      startTime: '18:00',
      endTime: '23:00',
      isOvernight: false,
      breakMinutes: 0,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
    {
      date: addDays(twoWeeksAgoMonday, 4),
      startTime: '10:00',
      endTime: '16:30',
      isOvernight: false,
      breakMinutes: 30,
      hourlyWage: 1200,
      workplace: 'コンビニ新宿店',
    },
    {
      date: addDays(twoWeeksAgoMonday, 6),
      startTime: '17:00',
      endTime: '22:00',
      isOvernight: false,
      breakMinutes: 0,
      hourlyWage: 1250,
      workplace: '駅前カフェ',
    },
  ];

  return samples.map((item, idx) => ({
    ...item,
    id: `sample_${idx + 1}_${Date.now()}`,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function loadShiftsFromStorage(): Shift[] {
  try {
    const initialized = localStorage.getItem(INIT_FLAG_KEY);
    const raw = localStorage.getItem(SHIFTS_STORAGE_KEY);

    if (!initialized && !raw) {
      const sample = createSampleShifts();
      localStorage.setItem(SHIFTS_STORAGE_KEY, JSON.stringify(sample));
      localStorage.setItem(INIT_FLAG_KEY, 'true');
      return sample;
    }

    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is Shift =>
        Boolean(s) &&
        typeof s.id === 'string' &&
        typeof s.date === 'string' &&
        typeof s.startTime === 'string' &&
        typeof s.endTime === 'string' &&
        typeof s.breakMinutes === 'number' &&
        typeof s.hourlyWage === 'number'
    );
  } catch {
    return [];
  }
}

export function saveShiftsToStorage(shifts: Shift[]): void {
  try {
    localStorage.setItem(SHIFTS_STORAGE_KEY, JSON.stringify(shifts));
    localStorage.setItem(INIT_FLAG_KEY, 'true');
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadLastHourlyWage(): number {
  try {
    const raw = localStorage.getItem(LAST_WAGE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 1200;
  } catch {
    return 1200;
  }
}

export function saveLastHourlyWage(wage: number): void {
  try {
    localStorage.setItem(LAST_WAGE_KEY, String(wage));
  } catch {
    // Ignore
  }
}

export function loadSalaryOptions(): SalaryOptions {
  try {
    const raw = localStorage.getItem(SALARY_OPTIONS_KEY);
    if (!raw) {
      return {
        includeNightPremium: true,
        transportMode: 'none',
        transportAmount: 500,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      includeNightPremium: Boolean(parsed.includeNightPremium),
      transportMode:
        parsed.transportMode === 'perShift' || parsed.transportMode === 'monthly'
          ? parsed.transportMode
          : 'none',
      transportAmount:
        typeof parsed.transportAmount === 'number' && parsed.transportAmount >= 0
          ? parsed.transportAmount
          : 500,
    };
  } catch {
    return {
      includeNightPremium: true,
      transportMode: 'none',
      transportAmount: 500,
    };
  }
}

export function saveSalaryOptions(options: SalaryOptions): void {
  try {
    localStorage.setItem(SALARY_OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // Ignore
  }
}
