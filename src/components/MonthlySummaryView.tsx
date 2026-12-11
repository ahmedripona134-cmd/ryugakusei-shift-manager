import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Shift } from '../types/shift';
import {
  WEEKLY_LIMIT_MINUTES,
  computeMonthlySummaries,
  computeMonthlySummaryForKey,
  formatCurrencyJPY,
  formatMinutesDecimalHours,
  formatMinutesToHoursText,
  formatMonthJapanese,
  getCurrentMonthKey,
  getWeeklyStatusLabel,
} from '../utils/calculations';

interface MonthlySummaryViewProps {
  shifts: Shift[];
}

export function MonthlySummaryView({ shifts }: MonthlySummaryViewProps) {
  const allMonthlySummaries = useMemo(
    () => computeMonthlySummaries(shifts),
    [shifts]
  );

  const monthOptions = useMemo(() => {
    const set = new Set(allMonthlySummaries.map((m) => m.monthKey));
    set.add(getCurrentMonthKey());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allMonthlySummaries]);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    () => monthOptions[0] ?? getCurrentMonthKey()
  );

  const activeMonthKey = monthOptions.includes(selectedMonth)
    ? selectedMonth
    : monthOptions[0];

  const activeSummary = useMemo(
    () => computeMonthlySummaryForKey(activeMonthKey, shifts),
    [activeMonthKey, shifts]
  );

  const chartMonths = useMemo(
    () => [...allMonthlySummaries].sort((a, b) => a.monthKey.localeCompare(b.monthKey)).slice(-6),
    [allMonthlySummaries]
  );

  const maxChartSalary = Math.max(
    1,
    ...chartMonths.map((m) => m.totalSalary)
  );

  return (
    <div className="space-y-6">
      {/* Top Month Selector */}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">月ごとの勤務・給与集計</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            月を選択すると、その月の合計勤務時間・給与および週別の28時間判定を確認できます。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="monthly-select"
            className="text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            表示月：
          </label>
          <select
            id="monthly-select"
            value={activeMonthKey}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {formatMonthJapanese(m)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Warning Banner if any week overlapping this month exceeds 28h */}
      {activeSummary.hasExceededWeek && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-5"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="text-xs leading-relaxed text-red-900 sm:text-sm">
            <strong className="font-bold">
              {activeSummary.label}に含まれる週のうち、{activeSummary.exceededWeeksCount}週で週28時間の上限を超過しています。
            </strong>
            <p className="mt-1 text-red-800">
              下の「週ごとの勤務時間内訳」で超過している週を確認し、シフトの調整をご検討ください。
            </p>
          </div>
        </div>
      )}

      {/* Selected Month KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            {activeSummary.label} 勤務時間合計
          </p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatMinutesToHoursText(activeSummary.totalMinutes)}
          </p>
          <p className="font-num mt-1 text-xs text-slate-500">
            {formatMinutesDecimalHours(activeSummary.totalMinutes)} 時間
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            {activeSummary.label} 給与合計
          </p>
          <p className="font-num mt-2 text-xl font-bold text-blue-700 sm:text-2xl">
            {formatCurrencyJPY(activeSummary.totalSalary)}
          </p>
          <p className="mt-1 text-xs text-slate-500">基本給合計</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">出勤日数・シフト数</p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {activeSummary.workDaysCount}日
          </p>
          <p className="font-num mt-1 text-xs text-slate-500">
            登録シフト {activeSummary.shiftCount}件
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">平均時給</p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {activeSummary.averageHourlyWage > 0
              ? formatCurrencyJPY(activeSummary.averageHourlyWage)
              : '¥0'}
          </p>
          <p className="mt-1 text-xs text-slate-500">時間加重平均</p>
        </div>
      </section>

      {/* Weekly Breakdown Inside Selected Month */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">
            {activeSummary.label} の週ごとの勤務時間（月〜日・28時間チェック）
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            月をまたぐ週（前月末・翌月初を含む月曜〜日曜）も合算して判定しています。
          </p>
        </div>

        <div className="divide-y divide-slate-200/80">
          {activeSummary.weeks.map((week) => {
            const ratio = Math.min(
              100,
              Math.round((week.totalMinutes / WEEKLY_LIMIT_MINUTES) * 100)
            );
            return (
              <div
                key={week.weekKey}
                className={`px-5 py-4 ${
                  week.status === 'exceeded' ? 'bg-red-50/40' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-num text-sm font-bold text-slate-900">
                      {week.label}
                    </span>
                    <span className="font-num text-xs text-slate-500">
                      シフト {week.shiftCount}件
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        week.status === 'exceeded'
                          ? 'text-red-700'
                          : week.status === 'warning'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {week.status === 'exceeded' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                      ) : week.status === 'warning' ? (
                        <Clock className="h-4 w-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      )}
                      {getWeeklyStatusLabel(week.status)}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      week.status === 'exceeded'
                        ? 'bg-red-600'
                        : week.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-blue-600'
                    }`}
                    style={{ width: `${ratio}%` }}
                  />
                </div>

                <div className="font-num mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    週間合計：
                    <strong className="text-slate-900">
                      {formatMinutesToHoursText(week.totalMinutes)}
                    </strong>{' '}
                    / 28時間00分
                    {week.status === 'exceeded' && (
                      <span className="ml-2 font-bold text-red-700">
                        （+{formatMinutesToHoursText(week.exceededMinutes)} 超過）
                      </span>
                    )}
                  </span>
                  <span>週間給与：{formatCurrencyJPY(week.totalSalary)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* All-Months Comparison Chart & Table */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">月別比較一覧</h3>
        </div>

        {allMonthlySummaries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            まだシフトが登録されていないため、月別比較は表示されません。
          </div>
        ) : (
          <div className="p-5 space-y-6">
            {/* Visual Bar Chart */}
            <div className="space-y-3">
              {chartMonths.map((m) => {
                const widthPercent = Math.max(
                  4,
                  Math.round((m.totalSalary / maxChartSalary) * 100)
                );
                const isSelected = m.monthKey === activeMonthKey;
                return (
                  <button
                    key={m.monthKey}
                    type="button"
                    onClick={() => setSelectedMonth(m.monthKey)}
                    className={`block w-full rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-blue-300 bg-blue-50/50'
                        : 'border-slate-200/80 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">{m.label}</span>
                      <div className="font-num flex items-center gap-3 text-slate-700">
                        <span>{formatMinutesToHoursText(m.totalMinutes)}</span>
                        <span className="font-bold text-blue-700">
                          {formatCurrencyJPY(m.totalSalary)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          m.hasExceededWeek ? 'bg-red-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Full Monthly Table */}
            <div className="overflow-x-auto border-t border-slate-200 pt-4">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pr-4 whitespace-nowrap">対象月</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">出勤日数</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">勤務回数</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">合計勤務時間</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">合計給与</th>
                    <th className="py-2.5 pl-4 whitespace-nowrap">週28時間判定</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {allMonthlySummaries.map((m) => (
                    <tr
                      key={m.monthKey}
                      onClick={() => setSelectedMonth(m.monthKey)}
                      className={`cursor-pointer transition-colors hover:bg-blue-50/40 ${
                        m.monthKey === activeMonthKey ? 'bg-blue-50/30' : ''
                      }`}
                    >
                      <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {m.label}
                      </td>
                      <td className="font-num px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                        {m.workDaysCount}日
                      </td>
                      <td className="font-num px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                        {m.shiftCount}回
                      </td>
                      <td className="font-num px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {formatMinutesToHoursText(m.totalMinutes)}
                      </td>
                      <td className="font-num px-4 py-3 text-right font-bold text-blue-700 whitespace-nowrap">
                        {formatCurrencyJPY(m.totalSalary)}
                      </td>
                      <td className="py-3 pl-4 whitespace-nowrap">
                        {m.hasExceededWeek ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            超過週あり（{m.exceededWeeksCount}週）
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            規定内
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
