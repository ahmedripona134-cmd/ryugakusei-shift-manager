import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SalaryOptions, Shift } from '../types/shift';
import {
  WEEKLY_LIMIT_HOURS,
  calculateSalaryBreakdown,
  formatCurrencyJPY,
  formatDateJapanese,
  formatMinutesDecimalHours,
  formatMinutesToHoursText,
  formatMonthJapanese,
  getCurrentMonthKey,
  getShiftBaseSalary,
  getShiftNightMinutes,
  getShiftNightPremium,
  getShiftWorkMinutes,
} from '../utils/calculations';

interface SalaryViewProps {
  shifts: Shift[];
  salaryOptions: SalaryOptions;
  onUpdateSalaryOptions: (next: SalaryOptions) => void;
}

export function SalaryView({
  shifts,
  salaryOptions,
  onUpdateSalaryOptions,
}: SalaryViewProps) {
  const [activeTab, setActiveTab] = useState<'actual' | 'simulator'>('actual');

  const availableMonths = useMemo(() => {
    const set = new Set(shifts.map((s) => s.date.slice(0, 7)));
    set.add(getCurrentMonthKey());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [shifts]);

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    availableMonths[0] ?? getCurrentMonthKey()
  );

  // Ensure selectedMonth remains valid
  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[0];

  const monthShifts = useMemo(
    () =>
      shifts
        .filter((s) => s.date.startsWith(activeMonth))
        .sort((a, b) =>
          a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
        ),
    [shifts, activeMonth]
  );

  const breakdown = useMemo(
    () => calculateSalaryBreakdown(monthShifts, salaryOptions),
    [monthShifts, salaryOptions]
  );

  // Simulator states
  const [simWage, setSimWage] = useState('1250');
  const [simHoursPerDay, setSimHoursPerDay] = useState('5');
  const [simDaysPerWeek, setSimDaysPerWeek] = useState('4');
  const [simWeeksPerMonth, setSimWeeksPerMonth] = useState<'4' | '4.33'>('4');

  const simResult = useMemo(() => {
    const wage = Number(simWage);
    const hours = Number(simHoursPerDay);
    const days = Number(simDaysPerWeek);
    const weeks = Number(simWeeksPerMonth);

    const errors: string[] = [];
    if (!Number.isFinite(wage) || wage <= 0) {
      errors.push('時給は1円以上で入力してください。');
    }
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      errors.push('1日の勤務時間は0時間より大きく24時間以下で入力してください。');
    }
    if (!Number.isFinite(days) || days <= 0 || days > 7) {
      errors.push('週の勤務日数は1日〜7日の範囲で入力してください。');
    }

    if (errors.length > 0) {
      return { valid: false as const, errors };
    }

    const weeklyHours = hours * days;
    const weeklyPay = Math.round(weeklyHours * wage);
    const monthlyHours = weeklyHours * weeks;
    const monthlyPay = Math.round(monthlyHours * wage);
    const yearlyPay = monthlyPay * 12;

    return {
      valid: true as const,
      weeklyHours,
      weeklyPay,
      monthlyHours,
      monthlyPay,
      yearlyPay,
      isOver28: weeklyHours > WEEKLY_LIMIT_HOURS,
    };
  }, [simWage, simHoursPerDay, simDaysPerWeek, simWeeksPerMonth]);

  return (
    <div className="space-y-6">
      {/* Segmented Mode Switch */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('actual')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'actual'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          登録シフトの給与明細
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'simulator'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          シフト・給与シミュレーター
        </button>
      </div>

      {activeTab === 'actual' ? (
        <div className="space-y-6">
          {/* Controls & Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Calculation Options */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">計算条件の設定</h2>
              <p className="mt-1 text-xs text-slate-500">
                対象月と手当の条件を選ぶと、下の支給額が自動で再計算されます。
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="salary-month"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    対象月
                  </label>
                  <select
                    id="salary-month"
                    value={activeMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthJapanese(m)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-slate-200/80 pt-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={salaryOptions.includeNightPremium}
                      onChange={(e) =>
                        onUpdateSalaryOptions({
                          ...salaryOptions,
                          includeNightPremium: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4.5 w-4.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">
                        深夜割増（22:00〜05:00 +25%）を計算する
                      </span>
                      <span className="block text-xs text-slate-500">
                        労働基準法に基づく深夜時間帯の割増賃金を自動で加算します。
                      </span>
                    </span>
                  </label>
                </div>

                <div className="border-t border-slate-200/80 pt-4 space-y-3">
                  <label
                    htmlFor="transport-mode"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    交通費の加算
                  </label>
                  <select
                    id="transport-mode"
                    value={salaryOptions.transportMode}
                    onChange={(e) =>
                      onUpdateSalaryOptions({
                        ...salaryOptions,
                        transportMode: e.target.value as SalaryOptions['transportMode'],
                      })
                    }
                    className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="none">交通費を含めない</option>
                    <option value="perShift">1勤務あたり（往復）で加算</option>
                    <option value="monthly">月額固定（定期代など）で加算</option>
                  </select>

                  {salaryOptions.transportMode !== 'none' && (
                    <div>
                      <label
                        htmlFor="transport-amount"
                        className="block text-xs font-medium text-slate-600"
                      >
                        {salaryOptions.transportMode === 'perShift'
                          ? '1勤務あたりの交通費（円）'
                          : '月額の交通費（円）'}
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="transport-amount"
                          type="number"
                          min={0}
                          max={100000}
                          value={salaryOptions.transportAmount}
                          onChange={(e) =>
                            onUpdateSalaryOptions({
                              ...salaryOptions,
                              transportAmount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="font-num block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-slate-500">
                          円
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Payroll Breakdown Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {formatMonthJapanese(activeMonth)} 支給見込み額
                  </p>
                  <p className="font-num mt-1 text-3xl font-bold text-blue-700 sm:text-4xl">
                    {formatCurrencyJPY(breakdown.grandTotal)}
                  </p>
                </div>
                <div className="font-num text-right text-xs text-slate-500">
                  <div>出勤回数：{monthShifts.length}回</div>
                  <div>
                    総実働：{formatMinutesToHoursText(breakdown.totalMinutes)}（
                    {formatMinutesDecimalHours(breakdown.totalMinutes)}h）
                  </div>
                </div>
              </div>

              <dl className="mt-4 divide-y divide-slate-200/80 text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-600">基本給合計（時給 × 実働時間）</dt>
                  <dd className="font-num font-semibold text-slate-900">
                    {formatCurrencyJPY(breakdown.baseSalary)}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-600">
                    深夜割増手当（22:00〜05:00 ·{' '}
                    <span className="font-num">
                      {formatMinutesToHoursText(breakdown.nightMinutes)}
                    </span>
                    ）
                  </dt>
                  <dd className="font-num font-semibold text-slate-900">
                    {salaryOptions.includeNightPremium
                      ? `+${formatCurrencyJPY(breakdown.nightPremium)}`
                      : '対象外（OFF）'}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-600">交通費</dt>
                  <dd className="font-num font-semibold text-slate-900">
                    +{formatCurrencyJPY(breakdown.transportTotal)}
                  </dd>
                </div>

                <div className="flex items-center justify-between pt-3.5 font-bold">
                  <dt className="text-slate-900">合計支給見込み額</dt>
                  <dd className="font-num text-lg text-blue-700">
                    {formatCurrencyJPY(breakdown.grandTotal)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500">
                ※ 実際の給与明細では、勤務先の端数処理（1分単位・15分単位）や所得税の源泉徴収額によって数円〜数百円の差が生じる場合があります。
              </p>
            </section>
          </div>

          {/* Shift-by-Shift Breakdown Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {formatMonthJapanese(activeMonth)} のシフト別給与内訳
              </h3>
            </div>

            {monthShifts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {formatMonthJapanese(activeMonth)} に登録されたシフトはありません。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3 whitespace-nowrap">勤務日</th>
                      <th className="px-4 py-3 whitespace-nowrap">勤務時間</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">実働</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">時給</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">基本給</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">深夜割増</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">小計</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {monthShifts.map((shift) => {
                      const workMin = getShiftWorkMinutes(shift);
                      const base = getShiftBaseSalary(shift);
                      const nightMin = getShiftNightMinutes(shift);
                      const nightPay = salaryOptions.includeNightPremium
                        ? getShiftNightPremium(shift)
                        : 0;
                      const subtotal = base + nightPay;

                      return (
                        <tr key={shift.id} className="hover:bg-slate-50/70">
                          <td className="font-num px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                            {formatDateJapanese(shift.date)}
                          </td>
                          <td className="font-num px-4 py-3 text-slate-600 whitespace-nowrap">
                            {shift.startTime}〜{shift.isOvernight ? '翌' : ''}
                            {shift.endTime}
                          </td>
                          <td className="font-num px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                            {formatMinutesToHoursText(workMin)}
                          </td>
                          <td className="font-num px-4 py-3 text-right text-slate-600 whitespace-nowrap">
                            {formatCurrencyJPY(shift.hourlyWage)}
                          </td>
                          <td className="font-num px-4 py-3 text-right text-slate-900 whitespace-nowrap">
                            {formatCurrencyJPY(base)}
                          </td>
                          <td className="font-num px-4 py-3 text-right text-slate-600 whitespace-nowrap">
                            {nightPay > 0
                              ? `+${formatCurrencyJPY(nightPay)} (${formatMinutesToHoursText(nightMin)})`
                              : '¥0'}
                          </td>
                          <td className="font-num px-4 py-3 text-right font-bold text-blue-700 whitespace-nowrap">
                            {formatCurrencyJPY(subtotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Interactive Salary Simulator */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
            <h2 className="text-base font-bold text-slate-900">
              希望シフトの給与シミュレーター
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              時給・1日の時間・週の日数から、週28時間制限と月収・年収の目安を試算できます。
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="sim-wage"
                  className="block text-sm font-semibold text-slate-800"
                >
                  時給（円）
                </label>
                <input
                  id="sim-wage"
                  type="number"
                  min={1}
                  value={simWage}
                  onChange={(e) => setSimWage(e.target.value)}
                  className="font-num mt-1.5 block min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sim-hours"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    1日の実働時間（時間）
                  </label>
                  <input
                    id="sim-hours"
                    type="number"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={simHoursPerDay}
                    onChange={(e) => setSimHoursPerDay(e.target.value)}
                    className="font-num mt-1.5 block min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-days"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    週の勤務日数（日）
                  </label>
                  <input
                    id="sim-days"
                    type="number"
                    min={1}
                    max={7}
                    step={1}
                    value={simDaysPerWeek}
                    onChange={(e) => setSimDaysPerWeek(e.target.value)}
                    className="font-num mt-1.5 block min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  1か月の週数換算
                </span>
                <div className="mt-1.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSimWeeksPerMonth('4')}
                    className={`min-h-[42px] flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      simWeeksPerMonth === '4'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    4週間で計算（標準）
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimWeeksPerMonth('4.33')}
                    className={`min-h-[42px] flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      simWeeksPerMonth === '4.33'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    4.33週間で計算（月平均）
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
            <h3 className="text-base font-bold text-slate-900">試算結果</h3>

            {!simResult.valid ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <ul className="list-disc space-y-1 pl-4">
                  {simResult.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {simResult.isOver28 ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800">
                    <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" />
                    <div>
                      <strong className="block font-bold">
                        週28時間の上限を超過しています（週 {simResult.weeklyHours}時間）
                      </strong>
                      <span>
                        留学生の資格外活動許可では週28時間以内が上限です。1日の時間または勤務日数を調整してください。
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
                    <span>
                      週間勤務時間は{' '}
                      <strong className="font-num">{simResult.weeklyHours}時間</strong>{' '}
                      で、週28時間の上限以内です。
                    </span>
                  </div>
                )}

                <dl className="divide-y divide-slate-200/80 border-t border-slate-200/80 text-sm">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-600">週間勤務時間</dt>
                    <dd
                      className={`font-num font-bold ${
                        simResult.isOver28 ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      {simResult.weeklyHours.toFixed(1)} 時間 / 週
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-600">週間給与見込み</dt>
                    <dd className="font-num font-semibold text-slate-900">
                      {formatCurrencyJPY(simResult.weeklyPay)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-600">月間勤務時間見込み</dt>
                    <dd className="font-num font-semibold text-slate-900">
                      {simResult.monthlyHours.toFixed(1)} 時間 / 月
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="font-semibold text-slate-900">月収見込み</dt>
                    <dd className="font-num text-xl font-bold text-blue-700">
                      {formatCurrencyJPY(simResult.monthlyPay)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-600">年収見込み（12か月換算）</dt>
                    <dd className="font-num font-semibold text-slate-900">
                      {formatCurrencyJPY(simResult.yearlyPay)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
