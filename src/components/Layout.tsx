import React from 'react';
import {
  BarChart3,
  Calculator,
  CalendarPlus,
  Home,
  ListChecks,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { NavScreen } from '../types/shift';

interface LayoutProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
  onStartNewShift: () => void;
  onLoadSampleData: () => void;
  onRequestClearAll: () => void;
  hasShifts: boolean;
  exceededWeeksCount: number;
  children: React.ReactNode;
}

interface NavItem {
  id: NavScreen;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'ホーム', mobileLabel: 'ホーム', icon: Home },
  { id: 'register', label: 'シフト登録', mobileLabel: 'シフト登録', icon: CalendarPlus },
  { id: 'list', label: 'シフト一覧', mobileLabel: 'シフト一覧', icon: ListChecks },
  { id: 'salary', label: '給与計算', mobileLabel: '給与計算', icon: Calculator },
  { id: 'monthly', label: '月間集計', mobileLabel: '月間集計', icon: BarChart3 },
];

const SCREEN_TITLES: Record<NavScreen, string> = {
  home: 'ホーム',
  register: 'シフト登録',
  list: 'シフト一覧',
  salary: '給与計算',
  monthly: '月間集計',
};

export function Layout({
  activeScreen,
  onNavigate,
  onStartNewShift,
  onLoadSampleData,
  onRequestClearAll,
  hasShifts,
  exceededWeeksCount,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="block text-base font-bold tracking-tight text-blue-700 whitespace-nowrap">
              留学生シフト・給与管理
            </span>
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="メインナビゲーション">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'register' ? onStartNewShift() : onNavigate(item.id)
                }
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-blue-50/70 hover:text-blue-700'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          {exceededWeeksCount > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800">
              週28時間を超過している週が
              <span className="font-num mx-1 font-bold">{exceededWeeksCount}</span>
              週あります。
            </div>
          )}

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>サンプルデータを読み込む</span>
            </button>
            {hasShifts && (
              <button
                type="button"
                onClick={onRequestClearAll}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>すべてのデータを削除</span>
              </button>
            )}
          </div>
          <p className="px-2 text-[11px] leading-relaxed text-slate-400">
            入力データはお使いのブラウザ（localStorage）に自動保存されます。
          </p>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="lg:pl-64">
        {/* Top Bar (Desktop & Mobile compact header) */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="text-sm font-bold text-blue-700 lg:hidden whitespace-nowrap">
                シフト管理
              </span>
              <span className="text-slate-300 lg:hidden" aria-hidden="true">
                /
              </span>
              <h1 className="truncate text-sm font-bold text-slate-900 lg:text-lg">
                {SCREEN_TITLES[activeScreen]}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeScreen !== 'register' && (
                <button
                  type="button"
                  onClick={onStartNewShift}
                  className="inline-flex min-h-[36px] lg:min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 lg:px-4 lg:py-2 text-xs lg:text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>シフト登録</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-12">
          {children}

          {/* Mobile Data Utilities */}
          <div className="mt-8 border-t border-slate-200 pt-5 lg:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onLoadSampleData}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>サンプルデータを読み込む</span>
              </button>
              {hasShifts && (
                <button
                  type="button"
                  onClick={onRequestClearAll}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>すべてのデータを削除</span>
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              データはお使いのブラウザ（localStorage）に自動保存されます。
            </p>
          </div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 screens) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
        aria-label="モバイルナビゲーション"
      >
        <div className="grid h-15 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'register' ? onStartNewShift() : onNavigate(item.id)
                }
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-[10px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'stroke-[2.25]' : ''}`} />
                <span className="truncate max-w-full">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
