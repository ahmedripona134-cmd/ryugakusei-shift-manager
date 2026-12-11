import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Save, X } from 'lucide-react';
import { Shift, ShiftFormErrors, ShiftFormInput } from '../types/shift';
import {
  WEEKLY_LIMIT_MINUTES,
  formatCurrencyJPY,
  formatDateJapanese,
  formatMinutesDecimalHours,
  formatMinutesToHoursText,
  formatShortDateJapanese,
  getShiftBaseSalary,
  getShiftSpanMinutes,
  getShiftWorkMinutes,
  getTodayDateStr,
  getWeekEndDate,
  getWeekStartKey,
  getWeeklyStatus,
  validateShiftInput,
} from '../utils/calculations';

interface ShiftFormViewProps {
  shifts: Shift[];
  editingShift: Shift | null;
  defaultHourlyWage: number;
  onSaveShift: (data: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>, editingId?: string) => void;
  onCancelEdit: () => void;
}

const BREAK_PRESETS = [0, 15, 30, 45, 60];

export function ShiftFormView({
  shifts,
  editingShift,
  defaultHourlyWage,
  onSaveShift,
  onCancelEdit,
}: ShiftFormViewProps) {
  const [form, setForm] = useState<ShiftFormInput>(() =>
    editingShift
      ? {
          date: editingShift.date,
          startTime: editingShift.startTime,
          endTime: editingShift.endTime,
          isOvernight: Boolean(editingShift.isOvernight),
          breakMinutes: String(editingShift.breakMinutes),
          hourlyWage: String(editingShift.hourlyWage),
          workplace: editingShift.workplace,
        }
      : {
          date: getTodayDateStr(),
          startTime: '17:00',
          endTime: '22:00',
          isOvernight: false,
          breakMinutes: '0',
          hourlyWage: String(defaultHourlyWage),
          workplace: '',
        }
  );

  const [errors, setErrors] = useState<ShiftFormErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    if (editingShift) {
      setForm({
        date: editingShift.date,
        startTime: editingShift.startTime,
        endTime: editingShift.endTime,
        isOvernight: Boolean(editingShift.isOvernight),
        breakMinutes: String(editingShift.breakMinutes),
        hourlyWage: String(editingShift.hourlyWage),
        workplace: editingShift.workplace,
      });
    } else {
      setForm({
        date: getTodayDateStr(),
        startTime: '17:00',
        endTime: '22:00',
        isOvernight: false,
        breakMinutes: '0',
        hourlyWage: String(defaultHourlyWage),
        workplace: '',
      });
    }
    setErrors({});
    setHasSubmitted(false);
  }, [editingShift, defaultHourlyWage]);

  const updateField = <K extends keyof ShiftFormInput>(
    key: K,
    value: ShiftFormInput[K]
  ) => {
    const next = { ...form, [key]: value };
    setForm(next);
    if (hasSubmitted) {
      setErrors(validateShiftInput(next));
    }
  };

  // Live preview calculation (only when span is valid)
  const preview = useMemo(() => {
    const validationErrors = validateShiftInput(form);
    const hasTimeError = Boolean(
      validationErrors.date ||
        validationErrors.startTime ||
        validationErrors.endTime ||
        validationErrors.breakMinutes
    );

    const breakNum = Number(form.breakMinutes);
    const wageNum = Number(form.hourlyWage);
    const span = getShiftSpanMinutes(form.startTime, form.endTime, form.isOvernight);

    const validWorkMinutes =
      !hasTimeError && span > 0 && Number.isFinite(breakNum)
        ? getShiftWorkMinutes({
            startTime: form.startTime,
            endTime: form.endTime,
            isOvernight: form.isOvernight,
            breakMinutes: breakNum,
          })
        : 0;

    const validSalary =
      validWorkMinutes > 0 && !validationErrors.hourlyWage && Number.isFinite(wageNum)
        ? getShiftBaseSalary({
            startTime: form.startTime,
            endTime: form.endTime,
            isOvernight: form.isOvernight,
            breakMinutes: breakNum,
            hourlyWage: wageNum,
          })
        : 0;

    let weekLabel = '';
    let existingWeekMinutes = 0;
    if (/^\d{4}-\d{2}-\d{2}$/.test(form.date) && !validationErrors.date) {
      const weekKey = getWeekStartKey(form.date);
      const weekEnd = getWeekEndDate(weekKey);
      weekLabel = `${formatShortDateJapanese(weekKey)} 〜 ${formatShortDateJapanese(weekEnd)}`;
      existingWeekMinutes = shifts
        .filter((s) => s.id !== editingShift?.id && getWeekStartKey(s.date) === weekKey)
        .reduce((acc, s) => acc + getShiftWorkMinutes(s), 0);
    }

    const projectedWeekMinutes = existingWeekMinutes + validWorkMinutes;
    const projectedStatus = getWeeklyStatus(projectedWeekMinutes);

    return {
      isCalculable: !hasTimeError && validWorkMinutes > 0,
      validWorkMinutes,
      validSalary,
      weekLabel,
      existingWeekMinutes,
      projectedWeekMinutes,
      projectedStatus,
    };
  }, [form, shifts, editingShift]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    const nextErrors = validateShiftInput(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSaveShift(
      {
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        isOvernight: form.isOvernight,
        breakMinutes: Number(form.breakMinutes),
        hourlyWage: Number(form.hourlyWage),
        workplace: form.workplace.trim(),
      },
      editingShift?.id
    );
  };

  const errorMessages = Object.values(errors).filter(Boolean);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Form Column */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingShift ? 'シフトを編集' : '新しいシフトを登録'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              勤務日・勤務時間・休憩時間・時給を入力してください。
            </p>
          </div>
          {editingShift && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              <span>編集をやめる</span>
            </button>
          )}
        </div>

        {/* Form-level Validation Error Summary */}
        {errorMessages.length > 0 && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-bold text-red-900">
                  入力内容に確認が必要な項目があります（{errorMessages.length}件）
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-red-800">
                  {errorMessages.map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-5">
          {/* Date & Workplace */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="shift-date"
                className="block text-sm font-semibold text-slate-800"
              >
                勤務日 <span className="text-red-600">*</span>
              </label>
              <input
                id="shift-date"
                type="date"
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                aria-invalid={Boolean(errors.date)}
                className={`font-num mt-1.5 block min-h-[46px] w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.date
                    ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.date}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="shift-workplace"
                className="block text-sm font-semibold text-slate-800"
              >
                勤務先・メモ <span className="text-xs font-normal text-slate-400">（任意）</span>
              </label>
              <input
                id="shift-workplace"
                type="text"
                maxLength={45}
                placeholder="例：駅前カフェ、コンビニ"
                value={form.workplace}
                onChange={(e) => updateField('workplace', e.target.value)}
                aria-invalid={Boolean(errors.workplace)}
                className={`mt-1.5 block min-h-[46px] w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.workplace
                    ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
              {errors.workplace && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.workplace}
                </p>
              )}
            </div>
          </div>

          {/* Start Time & End Time */}
          <div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shift-start"
                  className="block text-sm font-semibold text-slate-800"
                >
                  開始時間 <span className="text-red-600">*</span>
                </label>
                <input
                  id="shift-start"
                  type="time"
                  value={form.startTime}
                  onChange={(e) => updateField('startTime', e.target.value)}
                  aria-invalid={Boolean(errors.startTime)}
                  className={`font-num mt-1.5 block min-h-[46px] w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.startTime
                      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                {errors.startTime && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.startTime}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="shift-end"
                  className="block text-sm font-semibold text-slate-800"
                >
                  終了時間 <span className="text-red-600">*</span>
                </label>
                <input
                  id="shift-end"
                  type="time"
                  value={form.endTime}
                  onChange={(e) => updateField('endTime', e.target.value)}
                  aria-invalid={Boolean(errors.endTime)}
                  className={`font-num mt-1.5 block min-h-[46px] w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.endTime
                      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                {errors.endTime && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.endTime}
                  </p>
                )}
              </div>
            </div>

            <label className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 select-none">
              <input
                type="checkbox"
                checked={form.isOvernight}
                onChange={(e) => updateField('isOvernight', e.target.checked)}
                className="h-4.5 w-4.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>翌日までの勤務（日付またぎ・深夜シフト）</span>
            </label>
          </div>

          {/* Break Minutes & Hourly Wage */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="shift-break"
                className="block text-sm font-semibold text-slate-800"
              >
                休憩時間（分） <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="shift-break"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={600}
                  step={1}
                  value={form.breakMinutes}
                  onChange={(e) => updateField('breakMinutes', e.target.value)}
                  aria-invalid={Boolean(errors.breakMinutes)}
                  className={`font-num block min-h-[46px] w-full rounded-xl border py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.breakMinutes
                      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                  分
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BREAK_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => updateField('breakMinutes', String(min))}
                    className={`font-num min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      form.breakMinutes === String(min)
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {min}分
                  </button>
                ))}
              </div>
              {errors.breakMinutes && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.breakMinutes}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="shift-wage"
                className="block text-sm font-semibold text-slate-800"
              >
                時給（円） <span className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="shift-wage"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50000}
                  step={1}
                  value={form.hourlyWage}
                  onChange={(e) => updateField('hourlyWage', e.target.value)}
                  aria-invalid={Boolean(errors.hourlyWage)}
                  className={`font-num block min-h-[46px] w-full rounded-xl border py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.hourlyWage
                      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                  円
                </span>
              </div>
              {errors.hourlyWage && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.hourlyWage}
                </p>
              )}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            {editingShift && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="min-h-[46px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                キャンセル
              </button>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
            >
              <Save className="h-4 w-4 shrink-0" />
              <span>{editingShift ? '変更を保存する' : 'シフトを登録する'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Right Column: Live Calculation & 28h Weekly Check */}
      <aside className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900">計算プレビュー</h3>
          <p className="mt-1 text-xs text-slate-500">
            入力中のシフト時間と、同じ週の合計時間をリアルタイムで確認できます。
          </p>

          <dl className="mt-4 divide-y divide-slate-200/80 border-t border-slate-200/80 text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">勤務日</dt>
              <dd className="font-num font-semibold text-slate-900">
                {form.date ? formatDateJapanese(form.date) : '未選択'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">実働時間（休憩除く）</dt>
              <dd className="font-num font-bold text-slate-900">
                {preview.isCalculable ? (
                  <>
                    {formatMinutesToHoursText(preview.validWorkMinutes)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({formatMinutesDecimalHours(preview.validWorkMinutes)}h)
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400">--</span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">見込み給与（基本給）</dt>
              <dd className="font-num text-base font-bold text-blue-700">
                {preview.isCalculable ? formatCurrencyJPY(preview.validSalary) : '--'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Target Week 28h Simulation Card */}
        {preview.weekLabel && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">対象週の28時間チェック</h3>
              <span className="font-num text-xs text-slate-500">{preview.weekLabel}</span>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>登録済みの勤務時間</span>
                <span className="font-num font-medium text-slate-900">
                  {formatMinutesToHoursText(preview.existingWeekMinutes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>このシフト追加後の週合計</span>
                <span
                  className={`font-num font-bold ${
                    preview.projectedStatus === 'exceeded'
                      ? 'text-red-700'
                      : preview.projectedStatus === 'warning'
                        ? 'text-amber-700'
                        : 'text-blue-700'
                  }`}
                >
                  {formatMinutesToHoursText(preview.projectedWeekMinutes)}
                </span>
              </div>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  preview.projectedStatus === 'exceeded'
                    ? 'bg-red-600'
                    : preview.projectedStatus === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((preview.projectedWeekMinutes / WEEKLY_LIMIT_MINUTES) * 100)
                  )}%`,
                }}
              />
            </div>

            {preview.projectedStatus === 'exceeded' ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <strong className="block font-bold">
                    警告：このシフトを登録すると週28時間を超過します
                  </strong>
                  <span>
                    上限を{' '}
                    <span className="font-num font-bold">
                      {formatMinutesToHoursText(
                        preview.projectedWeekMinutes - WEEKLY_LIMIT_MINUTES
                      )}
                    </span>{' '}
                    超えます。開始・終了時間やシフト日の調整をご検討ください。
                  </span>
                </div>
              </div>
            ) : preview.projectedStatus === 'warning' ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  週28時間の上限まで残り{' '}
                  <strong className="font-num">
                    {formatMinutesToHoursText(
                      WEEKLY_LIMIT_MINUTES - preview.projectedWeekMinutes
                    )}
                  </strong>{' '}
                  です。上限を超えないようご注意ください。
                </span>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  登録後も週28時間以内です（残り{' '}
                  <strong className="font-num">
                    {formatMinutesToHoursText(
                      WEEKLY_LIMIT_MINUTES - preview.projectedWeekMinutes
                    )}
                  </strong>
                  ）。
                </span>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
