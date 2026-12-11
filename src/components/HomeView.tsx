import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import { NavScreen, Shift, WeeklySummary } from '../types/shift';
import {
  WEEKLY_LIMIT_HOURS,
  WEEKLY_LIMIT_MINUTES,
  computeMonthlySummaryForKey,
  computeWeeklySummaries,
  formatCurrencyJPY,
  formatDateJapanese,
  formatMinutesDecimalHours,
  formatMinutesToHoursText,
  getCurrentMonthKey,
  getShiftBaseSalary,
  getShiftWorkMinutes,
  getTodayDateStr,
  getWeekEndDate,
  getWeekStartKey,
  getWeeklyStatusLabel,
  formatShortDateJapanese,
} from '../utils/calculations';

interface HomeViewProps {
  shifts: Shift[];
  onNavigate: (screen: NavScreen) => void;
  onStartNewShift: () => void;
  onEditShift: (shift: Shift) => void;
  onLoadSampleData: () => void;
}

export function HomeView({
  shifts,
  onNavigate,
  onStartNewShift,
  onEditShift,
  onLoadSampleData,
}: HomeViewProps) {
  const todayStr = getTodayDateStr();
  const currentWeekKey = getWeekStartKey(todayStr);
  const currentWeekEnd = getWeekEndDate(currentWeekKey);
  const currentMonthKey = getCurrentMonthKey();

  const weeklySummaries = computeWeeklySummaries(shifts);
  const currentWeekSummary: WeeklySummary = weeklySummaries.find(
    (w) => w.weekKey === currentWeekKey
  ) ?? {
    weekKey: currentWeekKey,
    startDate: currentWeekKey,
    endDate: currentWeekEnd,
    label: `${formatShortDateJapanese(currentWeekKey)} 〜 ${formatShortDateJapanese(currentWeekEnd)}`,
    totalMinutes: 0,
    totalSalary: 0,
    shiftCount: 0,
    status: 'safe',
    exceededMinutes: 0,
    remainingMinutes: WEEKLY_LIMIT_MINUTES,
    shifts: [],
  };

  const exceededWeeks = weeklySummaries.filter((w) => w.status === 'exceeded');
  const currentMonthSummary = computeMonthlySummaryForKey(currentMonthKey, shifts);

  const progressRatio = Math.min(
    100,
    Math.round((currentWeekSummary.totalMinutes / WEEKLY_LIMIT_MINUTES) * 100)
  );

  const recentShifts = [...shifts]
    .sort((a, b) =>
      a.date === b.date ? b.startTime.localeCompare(a.startTime) : b.date.localeCompare(a.date)
    )
    .slice(0, 5);

  const recentWeeks = weeklySummaries.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Global Weekly 28h Over-limit Warning Banner */}
      {exceededWeeks.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <h2 className="text-sm font-bold text-red-900 sm:text-base">
                  週28時間の上限を超えている週があります（{exceededWeeks.length}週）
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-red-800 sm:text-sm">
                  留学生の資格外活動許可では、アルバイトは原則「1週間あたり28時間以内」と定められています。
                  対象週：
                  {exceededWeeks
                    .slice(0, 3)
                    .map(
                      (w) =>
                        `${w.label}（${formatMinutesToHoursText(w.totalMinutes)} / +${formatMinutesToHoursText(w.exceededMinutes)}超過）`
                    )
                    .join('、')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('list')}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100/50 whitespace-nowrap shrink-0"
            >
              <span>該当シフトを確認</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Hero Panel: This Week's 28h Compliance Tracker */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              今週の勤務状況（月曜〜日曜） · {currentWeekSummary.label}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-num text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {formatMinutesToHoursText(currentWeekSummary.totalMinutes)}
              </span>
              <span className="font-num text-sm text-slate-500">
                / 上限 {WEEKLY_LIMIT_HOURS}時間00分（{formatMinutesDecimalHours(currentWeekSummary.totalMinutes)}h）
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentWeekSummary.status === 'exceeded' ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {getWeeklyStatusLabel(currentWeekSummary.status)}
              </span>
            ) : currentWeekSummary.status === 'warning' ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                <Clock className="h-4 w-4 shrink-0" />
                {getWeeklyStatusLabel(currentWeekSummary.status)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {getWeeklyStatusLabel(currentWeekSummary.status)}
              </span>
            )}
          </div>
        </div>

        {/* 28-Hour Progress Bar */}
        <div className="mt-5">
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                currentWeekSummary.status === 'exceeded'
                  ? 'bg-red-600'
                  : currentWeekSummary.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-blue-600'
              }`}
              style={{ width: `${progressRatio}%` }}
            />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {currentWeekSummary.status === 'exceeded' ? (
                <strong className="text-red-700">
                  上限を {formatMinutesToHoursText(currentWeekSummary.exceededMinutes)} 超過しています
                </strong>
              ) : (
                <>
                  今週の残り勤務可能時間：
                  <strong className="font-num text-slate-900">
                    {formatMinutesToHoursText(currentWeekSummary.remainingMinutes)}
                  </strong>
                </>
              )}
            </span>
            <span className="font-num text-slate-500">
              今週の見込み給与：{formatCurrencyJPY(currentWeekSummary.totalSalary)}
            </span>
          </div>
        </div>
      </section>

      {/* 4-Column Monthly KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            {currentMonthSummary.label} 勤務時間
          </p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatMinutesToHoursText(currentMonthSummary.totalMinutes)}
          </p>
          <p className="font-num mt-1 text-xs text-slate-500">
            {formatMinutesDecimalHours(currentMonthSummary.totalMinutes)} 時間
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            {currentMonthSummary.label} 給与合計
          </p>
          <p className="font-num mt-2 text-xl font-bold text-blue-700 sm:text-2xl">
            {formatCurrencyJPY(currentMonthSummary.totalSalary)}
          </p>
          <p className="mt-1 text-xs text-slate-500">基本給ベース</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">今月の出勤回数</p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {currentMonthSummary.shiftCount}回
          </p>
          <p className="font-num mt-1 text-xs text-slate-500">
            出勤日数 {currentMonthSummary.workDaysCount}日
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">平均時給</p>
          <p className="font-num mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {currentMonthSummary.averageHourlyWage > 0
              ? formatCurrencyJPY(currentMonthSummary.averageHourlyWage)
              : '¥0'}
          </p>
          <p className="mt-1 text-xs text-slate-500">登録済みシフト全体平均</p>
        </div>
      </section>

      {shifts.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-base font-bold text-slate-900">
            まだシフトが登録されていません
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            最初のアルバイトシフトを登録すると、週ごとの28時間チェックや月間の給与集計が自動で表示されます。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartNewShift}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>最初のシフトを登録する</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>サンプルデータを読み込む</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Recent Shifts List */}
          <section className="rounded-2xl border border-slate-200 bg-white lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">最近のシフト</h2>
              <button
                type="button"
                onClick={() => onNavigate('list')}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                <span>すべて見る</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-200/80">
              {recentShifts.map((shift) => {
                const workMinutes = getShiftWorkMinutes(shift);
                const salary = getShiftBaseSalary(shift);
                return (
                  <div
                    key={shift.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold text-slate-900">
                        <span className="font-num">{formatDateJapanese(shift.date)}</span>
                        {shift.workplace && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="truncate text-slate-700">{shift.workplace}</span>
                          </>
                        )}
                      </div>
                      <div className="font-num mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>
                          {shift.startTime}〜{shift.isOvernight ? '翌' : ''}
                          {shift.endTime}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>休憩 {shift.breakMinutes}分</span>
                        <span aria-hidden="true">·</span>
                        <span>実働 {formatMinutesToHoursText(workMinutes)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-num text-sm font-bold text-slate-900">
                          {formatCurrencyJPY(salary)}
                        </div>
                        <div className="font-num text-[11px] text-slate-500">
                          時給 {formatCurrencyJPY(shift.hourlyWage)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditShift(shift)}
                        aria-label={`${formatDateJapanese(shift.date)}のシフトを編集`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Weeks Summary */}
          <section className="rounded-2xl border border-slate-200 bg-white lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">週ごとの勤務時間</h2>
              <button
                type="button"
                onClick={() => onNavigate('monthly')}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                <span>月間集計へ</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-200/80">
              {recentWeeks.map((week) => {
                const ratio = Math.min(
                  100,
                  Math.round((week.totalMinutes / WEEKLY_LIMIT_MINUTES) * 100)
                );
                return (
                  <div key={week.weekKey} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-num font-semibold text-slate-800">
                        {week.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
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
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          week.status === 'exceeded'
                            ? 'bg-red-600'
                            : week.status === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>

                    <div className="font-num mt-2 flex items-center justify-between text-xs text-slate-600">
                      <span>
                        {formatMinutesToHoursText(week.totalMinutes)} / 28時間00分
                      </span>
                      <span>{formatCurrencyJPY(week.totalSalary)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
