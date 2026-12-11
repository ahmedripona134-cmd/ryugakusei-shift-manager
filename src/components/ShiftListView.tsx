import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarPlus,
  Edit3,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Shift } from '../types/shift';
import {
  computeWeeklySummaries,
  formatCurrencyJPY,
  formatDateJapanese,
  formatMinutesToHoursText,
  formatMonthJapanese,
  getShiftBaseSalary,
  getShiftWorkMinutes,
  getWeekStartKey,
  getWeeklyStatusLabel,
} from '../utils/calculations';

interface ShiftListViewProps {
  shifts: Shift[];
  onEditShift: (shift: Shift) => void;
  onDeleteShift: (shift: Shift) => void;
  onStartNewShift: () => void;
}

type SortOption =
  | 'date_desc'
  | 'date_asc'
  | 'hours_desc'
  | 'hours_asc'
  | 'salary_desc'
  | 'salary_asc';

export function ShiftListView({
  shifts,
  onEditShift,
  onDeleteShift,
  onStartNewShift,
}: ShiftListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [onlyExceededWeeks, setOnlyExceededWeeks] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');

  const weeklyMap = useMemo(() => {
    const summaries = computeWeeklySummaries(shifts);
    return new Map(summaries.map((w) => [w.weekKey, w]));
  }, [shifts]);

  const availableMonths = useMemo(() => {
    const set = new Set(shifts.map((s) => s.date.slice(0, 7)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [shifts]);

  const filteredShifts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = shifts.filter((shift) => {
      if (monthFilter !== 'all' && !shift.date.startsWith(monthFilter)) {
        return false;
      }
      if (dateFrom && shift.date < dateFrom) {
        return false;
      }
      if (dateTo && shift.date > dateTo) {
        return false;
      }
      if (onlyExceededWeeks) {
        const week = weeklyMap.get(getWeekStartKey(shift.date));
        if (!week || week.status !== 'exceeded') return false;
      }
      if (query) {
        const jaDate = formatDateJapanese(shift.date).toLowerCase();
        const workplace = shift.workplace.toLowerCase();
        const rawDate = shift.date.toLowerCase();
        if (
          !rawDate.includes(query) &&
          !jaDate.includes(query) &&
          !workplace.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return a.date === b.date
            ? a.startTime.localeCompare(b.startTime)
            : a.date.localeCompare(b.date);
        case 'hours_desc':
          return getShiftWorkMinutes(b) - getShiftWorkMinutes(a);
        case 'hours_asc':
          return getShiftWorkMinutes(a) - getShiftWorkMinutes(b);
        case 'salary_desc':
          return getShiftBaseSalary(b) - getShiftBaseSalary(a);
        case 'salary_asc':
          return getShiftBaseSalary(a) - getShiftBaseSalary(b);
        case 'date_desc':
        default:
          return a.date === b.date
            ? b.startTime.localeCompare(a.startTime)
            : b.date.localeCompare(a.date);
      }
    });
  }, [
    shifts,
    searchQuery,
    dateFrom,
    dateTo,
    monthFilter,
    onlyExceededWeeks,
    sortBy,
    weeklyMap,
  ]);

  const summaryStats = useMemo(() => {
    const totalMinutes = filteredShifts.reduce(
      (acc, s) => acc + getShiftWorkMinutes(s),
      0
    );
    const totalSalary = filteredShifts.reduce(
      (acc, s) => acc + getShiftBaseSalary(s),
      0
    );
    return { totalMinutes, totalSalary };
  }, [filteredShifts]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    monthFilter !== 'all' ||
    onlyExceededWeeks;

  const resetFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setMonthFilter('all');
    setOnlyExceededWeeks(false);
    setSortBy('date_desc');
  };

  return (
    <div className="space-y-5">
      {/* Search, Filter & Sort Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          {/* Keyword / Date Search */}
          <div className="lg:col-span-4">
            <label
              htmlFor="list-search"
              className="block text-xs font-semibold text-slate-700"
            >
              日付・勤務先で検索
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="list-search"
                type="text"
                placeholder="例：2026-12、カフェ"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* Date Range */}
          <div className="lg:col-span-4">
            <span className="block text-xs font-semibold text-slate-700">
              期間指定（開始日 〜 終了日）
            </span>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="date"
                aria-label="検索開始日"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="font-num min-h-[44px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
              <span className="text-slate-400 shrink-0">〜</span>
              <input
                type="date"
                aria-label="検索終了日"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="font-num min-h-[44px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
            </div>
          </div>

          {/* Month Filter */}
          <div className="lg:col-span-2">
            <label
              htmlFor="list-month"
              className="block text-xs font-semibold text-slate-700"
            >
              月で絞り込み
            </label>
            <select
              id="list-month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">すべての月</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthJapanese(m)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <label
              htmlFor="list-sort"
              className="block text-xs font-semibold text-slate-700"
            >
              並べ替え
            </label>
            <div className="relative mt-1.5">
              <ArrowUpDown className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                id="list-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="date_desc">日付（新しい順）</option>
                <option value="date_asc">日付（古い順）</option>
                <option value="hours_desc">勤務時間（長い順）</option>
                <option value="hours_asc">勤務時間（短い順）</option>
                <option value="salary_desc">給与（高い順）</option>
                <option value="salary_asc">給与（低い順）</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3.5">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 select-none">
              <input
                type="checkbox"
                checked={onlyExceededWeeks}
                onChange={(e) => setOnlyExceededWeeks(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span>週28時間超過の週のみ表示</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>条件をリセット</span>
              </button>
            )}
          </div>

          <div className="font-num flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>
              表示件数：<strong className="text-slate-900">{filteredShifts.length}件</strong>
            </span>
            <span>
              合計時間：
              <strong className="text-slate-900">
                {formatMinutesToHoursText(summaryStats.totalMinutes)}
              </strong>
            </span>
            <span>
              合計給与：
              <strong className="text-blue-700">
                {formatCurrencyJPY(summaryStats.totalSalary)}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* Shift List Content */}
      {shifts.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-base font-bold text-slate-900">
            登録されているシフトがありません
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            「シフト登録」から勤務記録を追加するとここに一覧表示されます。
          </p>
          <button
            type="button"
            onClick={onStartNewShift}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>シフトを登録する</span>
          </button>
        </section>
      ) : filteredShifts.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-base font-bold text-slate-900">
            検索条件に一致するシフトが見つかりません
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            検索キーワードや期間指定を変更してお試しください。
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>絞り込みをリセット</span>
          </button>
        </section>
      ) : (
        <>
          {/* Desktop Table View */}
          <section className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3.5 whitespace-nowrap">勤務日</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">勤務時間</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">休憩</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">実働時間</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">時給</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">給与額</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">勤務先・メモ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">週判定</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {filteredShifts.map((shift) => {
                    const workMinutes = getShiftWorkMinutes(shift);
                    const salary = getShiftBaseSalary(shift);
                    const week = weeklyMap.get(getWeekStartKey(shift.date));

                    return (
                      <tr
                        key={shift.id}
                        className={`transition-colors hover:bg-blue-50/30 ${
                          week?.status === 'exceeded' ? 'bg-red-50/30' : ''
                        }`}
                      >
                        <td className="font-num px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {formatDateJapanese(shift.date)}
                        </td>
                        <td className="font-num px-4 py-3 text-slate-700 whitespace-nowrap">
                          {shift.startTime}〜{shift.isOvernight ? '翌' : ''}
                          {shift.endTime}
                        </td>
                        <td className="font-num px-4 py-3 text-right text-slate-600 whitespace-nowrap">
                          {shift.breakMinutes}分
                        </td>
                        <td className="font-num px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatMinutesToHoursText(workMinutes)}
                        </td>
                        <td className="font-num px-4 py-3 text-right text-slate-600 whitespace-nowrap">
                          {formatCurrencyJPY(shift.hourlyWage)}
                        </td>
                        <td className="font-num px-4 py-3 text-right font-bold text-blue-700 whitespace-nowrap">
                          {formatCurrencyJPY(salary)}
                        </td>
                        <td className="max-w-[160px] truncate px-4 py-3 text-slate-600">
                          {shift.workplace || '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {week ? (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                week.status === 'exceeded'
                                  ? 'text-red-700'
                                  : week.status === 'warning'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {week.status === 'exceeded' && (
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {getWeeklyStatusLabel(week.status)}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditShift(shift)}
                              aria-label={`${formatDateJapanese(shift.date)}のシフトを編集`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>編集</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteShift(shift)}
                              aria-label={`${formatDateJapanese(shift.date)}のシフトを削除`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>削除</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile Card List View */}
          <section className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white md:hidden">
            {filteredShifts.map((shift) => {
              const workMinutes = getShiftWorkMinutes(shift);
              const salary = getShiftBaseSalary(shift);
              const week = weeklyMap.get(getWeekStartKey(shift.date));

              return (
                <div
                  key={shift.id}
                  className={`p-4 ${week?.status === 'exceeded' ? 'bg-red-50/35' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-slate-900">
                        <span className="font-num">{formatDateJapanese(shift.date)}</span>
                        {shift.workplace && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="truncate font-medium text-slate-700">
                              {shift.workplace}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="font-num mt-1 text-xs text-slate-600">
                        {shift.startTime}〜{shift.isOvernight ? '翌' : ''}
                        {shift.endTime} · 休憩 {shift.breakMinutes}分 · 実働{' '}
                        {formatMinutesToHoursText(workMinutes)}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-num text-base font-bold text-blue-700">
                        {formatCurrencyJPY(salary)}
                      </div>
                      <div className="font-num text-[11px] text-slate-500">
                        時給 {formatCurrencyJPY(shift.hourlyWage)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    {week ? (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          week.status === 'exceeded'
                            ? 'text-red-700'
                            : week.status === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {week.status === 'exceeded' && (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {getWeeklyStatusLabel(week.status)}（週計{' '}
                        <span className="font-num">
                          {formatMinutesToHoursText(week.totalMinutes)}
                        </span>
                        ）
                      </span>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditShift(shift)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 whitespace-nowrap"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>編集</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteShift(shift)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>削除</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
