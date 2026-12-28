'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Cup } from '@/types/cup';
import { fetchCups, fetchDailySummary } from '@/lib/api';
import { CupCard } from '@/components/CupCard';
import { AddCupModal } from '@/components/AddCupModal';
import { CustomLogModal } from '@/components/CustomLogModal';
import { WaterLog } from '@/types/log';
import { WaterLogHistory } from '@/components/WaterLogHistory';
import {
  WaterProgressBar,
  DEFAULT_TARGET_AMOUNT,
  isValidTargetAmount,
} from '@/components/WaterProgressBar';
import { DateStepper } from '@/components/DateStepper';

// localStorageの保存キー
const TARGET_AMOUNT_STORAGE_KEY = 'water-tracker-target-amount';

function getTodayJst(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(dateString: string, days: number): string {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export default function Home() {
  const [cups, setCups] = useState<Cup[]>([]);
  const [logs, setLogs] = useState<WaterLog[]>([]);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isCustomLogModalOpen, setIsCustomLogModalOpen] =
    useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [targetAmount, setTargetAmount] = useState<number>(
    DEFAULT_TARGET_AMOUNT,
  );
  const [today] = useState<string>(() => getTodayJst());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayJst());
  const isToday = selectedDate === today;

  // サマリー（履歴・合計量）の再取得関数
  const loadSummary = useCallback(async (targetDate?: string) => {
    try {
      const summary = await fetchDailySummary(targetDate);
      setLogs(summary.logs);
      setTotalAmount(summary.total_amount_ml);
    } catch (err) {
      console.error('サマリー取得失敗', err);
      setError('データの取得に失敗しました。時間をおいて再度お試しください。');
    }
  }, []);

  // 初回マウント時に容器一覧とログサマリーを並列取得
  useEffect(() => {
    async function initData() {
      try {
        const savedTargetAmount = localStorage.getItem(
          TARGET_AMOUNT_STORAGE_KEY,
        );
        if (savedTargetAmount) {
          const parsedTargetAmount = Number(savedTargetAmount);
          if (isValidTargetAmount(parsedTargetAmount)) {
            setTargetAmount(parsedTargetAmount);
          }
        }

        const initialToday = getTodayJst();
        const [cupsData, summaryData] = await Promise.all([
          fetchCups(),
          fetchDailySummary(initialToday),
        ]);
        setCups(cupsData);
        setLogs(summaryData.logs);
        setTotalAmount(summaryData.total_amount_ml);
      } catch {
        setError(
          'データの取得に失敗しました。時間をおいて再度お試しください。',
        );
      } finally {
        setLoading(false);
      }
    }

    initData();
  }, []);

  const handleCupAdded = (newCup: Cup) => {
    setCups((prevCups) => [...prevCups, newCup]);
    showToast(`「${newCup.name}」を登録しました。`);
  };

  const handleCupDeleted = (cupId: number) => {
    const deletedCup = cups.find((cup) => cup.id === cupId);
    setCups((prevCups) => prevCups.filter((cup) => cup.id !== cupId));
    localStorage.removeItem(`water-tracker-bottle-logged-${cupId}`);
    showToast(`「${deletedCup?.name ?? '容器'}」を削除しました。`);
  };

  // 目標値を更新して localStorage に保存する関数
  const handleUpdateTargetAmount = (newTarget: number) => {
    setTargetAmount(newTarget);
    localStorage.setItem(TARGET_AMOUNT_STORAGE_KEY, String(newTarget));
  };

  const showToast = (message: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(message);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 2500);
  };

  useEffect(
    () => () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    },
    [],
  );

  // コップ記録時
  const handleLogSuccess = (amountMl: number, cupName: string) => {
    showToast(`${cupName} (${amountMl}ml) を記録しました！`);

    // 履歴・合計量を最新化（記録操作は今日だけ可能）
    loadSummary(today);
  };

  const handleDateChange = (date: string) => {
    if (date > today) return;
    setSelectedDate(date);
    setError(null);
    loadSummary(date);
  };

  const handleLogDeleted = (deletedLogId: number) => {
    if (typeof window !== 'undefined') {
      Object.keys(localStorage).forEach((storageKey) => {
        if (!storageKey.startsWith('water-tracker-bottle-logged-')) return;

        const value = localStorage.getItem(storageKey);
        if (!value) return;

        try {
          const stored = JSON.parse(value);
          if (stored.logId === deletedLogId) {
            localStorage.removeItem(storageKey);
          }
        } catch {
          const now = new Date();
          const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          if (value === today) localStorage.removeItem(storageKey);
        }
      });
      window.dispatchEvent(new Event('water-tracker-bottle-log-changed'));
    }

    loadSummary(today);
    showToast('記録を取り消しました。');
  };

  return (
    <main className="relative min-h-screen w-full max-w-[575px] bg-slate-50 p-6 mx-auto">
      {/* 画面上部のトースト通知 */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 transition-all duration-300">
          <div className="bg-slate-800 text-white text-sm font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
            <span className="text-blue-400">💧</span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <header className="mb-5 flex justify-between items-center">
        <div className="text-left">
          <h1 className="text-2xl font-bold">Water Tracker</h1>
        </div>
        {/* 新規容器追加ボタン（今日だけ表示） */}
        {isToday && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm cursor-pointer px-4 py-2 rounded-lg transition-colors flex items-center gap-1"
          >
            <span>＋</span> 容器を追加
          </button>
        )}
      </header>

      {/* ローディング状態 */}
      {loading && <p className="text-slate-500">データを読み込み中...</p>}

      {/* エラー状態 */}
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-4 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div>
          <DateStepper
            selectedDate={selectedDate}
            today={today}
            onPrevious={() => handleDateChange(shiftDate(selectedDate, -1))}
            onNext={() => handleDateChange(shiftDate(selectedDate, 1))}
            onToday={() => handleDateChange(today)}
            onSelectDate={handleDateChange}
          />

          {/* 進捗ゲージ */}
          <WaterProgressBar
            key={selectedDate}
            currentAmount={totalAmount}
            targetAmount={targetAmount}
            onUpdateTarget={handleUpdateTargetAmount}
            isToday={isToday}
          />

          {/* マイ容器セクション（今日だけ表示） */}
          {isToday && (
            <section className="mt-8">
              <h2 className="text-base font-bold text-slate-800 mb-3 text-left">
                マイ容器一覧
              </h2>

              {/* 容器一覧グリッド表示 */}
              {cups.length === 0 && (
                <p className="text-slate-400 text-center py-4">
                  登録されている容器がありません。
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {cups.map((cup) => (
                  <CupCard
                    key={cup.id}
                    cup={cup}
                    onDelete={handleCupDeleted}
                    onLogSuccess={(amountMl) =>
                      handleLogSuccess(amountMl, cup.name)
                    }
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsCustomLogModalOpen(true)}
                  className="w-full border rounded-lg p-4 bg-white flex flex-col justify-between items-center text-center transition-all cursor-pointer hover:bg-slate-200 active:scale-95"
                >
                  <h3 className="font-bold text-gray-800 text-base truncate w-full">
                    カスタム入力
                  </h3>
                  <p className="text-gray-500 font-medium">任意の量</p>
                  <span aria-hidden="true" className="mt-3 h-6" />
                </button>
              </div>
            </section>
          )}

          {/* 日別履歴セクション */}
          <WaterLogHistory
            logs={logs}
            selectedDate={selectedDate}
            isToday={isToday}
            onDataChange={handleLogDeleted}
          />
        </div>
      )}

      {/* モーダルコンポーネントを配置 */}
      <AddCupModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleCupAdded}
      />
      <CustomLogModal
        isOpen={isCustomLogModalOpen}
        onClose={() => setIsCustomLogModalOpen(false)}
        onSuccess={(amountMl) => handleLogSuccess(amountMl, 'カスタム入力')}
      />
    </main>
  );
}
