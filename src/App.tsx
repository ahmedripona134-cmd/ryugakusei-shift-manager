import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { HomeView } from './components/HomeView';
import { Layout } from './components/Layout';
import { MonthlySummaryView } from './components/MonthlySummaryView';
import { SalaryView } from './components/SalaryView';
import { ShiftFormView } from './components/ShiftFormView';
import { ShiftListView } from './components/ShiftListView';
import { NavScreen, SalaryOptions, Shift } from './types/shift';
import {
  computeWeeklySummaries,
  formatDateJapanese,
  formatMinutesToHoursText,
  getWeekStartKey,
} from './utils/calculations';
import {
  createSampleShifts,
  loadLastHourlyWage,
  loadSalaryOptions,
  loadShiftsFromStorage,
  saveLastHourlyWage,
  saveSalaryOptions,
  saveShiftsToStorage,
} from './utils/storage';

interface ToastState {
  type: 'success' | 'warning';
  message: string;
}

export default function App() {
  const [shifts, setShifts] = useState<Shift[]>(() => loadShiftsFromStorage());
  const [activeScreen, setActiveScreen] = useState<NavScreen>('home');
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [defaultWage, setDefaultWage] = useState<number>(() => loadLastHourlyWage());
  const [salaryOptions, setSalaryOptions] = useState<SalaryOptions>(() =>
    loadSalaryOptions()
  );

  const [shiftToDelete, setShiftToDelete] = useState<Shift | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    saveShiftsToStorage(shifts);
  }, [shifts]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const exceededWeeksCount = useMemo(() => {
    const weekly = computeWeeklySummaries(shifts);
    return weekly.filter((w) => w.status === 'exceeded').length;
  }, [shifts]);

  const handleNavigate = (screen: NavScreen) => {
    if (screen !== 'register') {
      setEditingShift(null);
    }
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewShift = () => {
    setEditingShift(null);
    setActiveScreen('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditShift = (shift: Shift) => {
    setEditingShift(shift);
    setActiveScreen('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveShift = (
    data: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => {
    const nowIso = new Date().toISOString();
    let updatedShifts: Shift[];

    if (editingId) {
      updatedShifts = shifts.map((s) =>
        s.id === editingId ? { ...s, ...data, updatedAt: nowIso } : s
      );
    } else {
      const newShift: Shift = {
        ...data,
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `shift_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updatedShifts = [newShift, ...shifts];
    }

    setShifts(updatedShifts);
    setDefaultWage(data.hourlyWage);
    saveLastHourlyWage(data.hourlyWage);
    setEditingShift(null);
    setActiveScreen('list');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const targetWeekKey = getWeekStartKey(data.date);
    const weekSummary = computeWeeklySummaries(updatedShifts).find(
      (w) => w.weekKey === targetWeekKey
    );

    if (weekSummary && weekSummary.status === 'exceeded') {
      setToast({
        type: 'warning',
        message: `${editingId ? 'シフトを更新' : 'シフトを登録'}しました。この週の勤務合計は ${formatMinutesToHoursText(
          weekSummary.totalMinutes
        )} となり、週28時間の上限を超過しています。`,
      });
    } else {
      setToast({
        type: 'success',
        message: editingId
          ? `${formatDateJapanese(data.date)} のシフトを更新しました。`
          : `${formatDateJapanese(data.date)} のシフトを登録しました。`,
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!shiftToDelete) return;
    const deletedDate = formatDateJapanese(shiftToDelete.date);
    setShifts((prev) => prev.filter((s) => s.id !== shiftToDelete.id));
    if (editingShift?.id === shiftToDelete.id) {
      setEditingShift(null);
    }
    setShiftToDelete(null);
    setToast({
      type: 'success',
      message: `${deletedDate} のシフトを削除しました。`,
    });
  };

  const handleLoadSampleData = () => {
    const sample = createSampleShifts();
    setShifts(sample);
    setEditingShift(null);
    setToast({
      type: 'success',
      message: 'サンプルデータを読み込みました。',
    });
  };

  const handleConfirmClearAll = () => {
    setShifts([]);
    setEditingShift(null);
    setConfirmClearAll(false);
    setToast({
      type: 'success',
      message: 'すべてのシフトデータを削除しました。',
    });
  };

  const handleUpdateSalaryOptions = (next: SalaryOptions) => {
    setSalaryOptions(next);
    saveSalaryOptions(next);
  };

  return (
    <Layout
      activeScreen={activeScreen}
      onNavigate={handleNavigate}
      onStartNewShift={handleStartNewShift}
      onLoadSampleData={handleLoadSampleData}
      onRequestClearAll={() => setConfirmClearAll(true)}
      hasShifts={shifts.length > 0}
      exceededWeeksCount={exceededWeeksCount}
    >
      {/* Inline Notification Banner */}
      {toast && (
        <div
          role="status"
          className={`mb-5 flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${
            toast.type === 'warning'
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-blue-200 bg-blue-50 text-blue-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {toast.type === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            )}
            <p className="font-medium leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="通知を閉じる"
            className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeScreen === 'home' && (
        <HomeView
          shifts={shifts}
          onNavigate={handleNavigate}
          onStartNewShift={handleStartNewShift}
          onEditShift={handleEditShift}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeScreen === 'register' && (
        <ShiftFormView
          shifts={shifts}
          editingShift={editingShift}
          defaultHourlyWage={defaultWage}
          onSaveShift={handleSaveShift}
          onCancelEdit={() => {
            setEditingShift(null);
            handleNavigate('list');
          }}
        />
      )}

      {activeScreen === 'list' && (
        <ShiftListView
          shifts={shifts}
          onEditShift={handleEditShift}
          onDeleteShift={(shift) => setShiftToDelete(shift)}
          onStartNewShift={handleStartNewShift}
        />
      )}

      {activeScreen === 'salary' && (
        <SalaryView
          shifts={shifts}
          salaryOptions={salaryOptions}
          onUpdateSalaryOptions={handleUpdateSalaryOptions}
        />
      )}

      {activeScreen === 'monthly' && <MonthlySummaryView shifts={shifts} />}

      {/* Delete Shift Confirmation Modal */}
      <ConfirmModal
        open={Boolean(shiftToDelete)}
        title="シフトを削除しますか？"
        message={
          shiftToDelete
            ? `${formatDateJapanese(shiftToDelete.date)}（${shiftToDelete.startTime}〜${
                shiftToDelete.isOvernight ? '翌' : ''
              }${shiftToDelete.endTime}）のシフトデータを削除します。この操作は元に戻せません。`
            : ''
        }
        confirmLabel="削除する"
        cancelLabel="キャンセル"
        isDanger
        onConfirm={handleConfirmDelete}
        onCancel={() => setShiftToDelete(null)}
      />

      {/* Clear All Data Confirmation Modal */}
      <ConfirmModal
        open={confirmClearAll}
        title="すべてのシフトデータを削除しますか？"
        message="ブラウザ（localStorage）に保存されているすべてのシフト記録を削除します。この操作は元に戻せません。"
        confirmLabel="すべて削除する"
        cancelLabel="キャンセル"
        isDanger
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAll(false)}
      />
    </Layout>
  );
}
