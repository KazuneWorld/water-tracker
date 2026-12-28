'use client';

import { useState, useSyncExternalStore } from 'react';
import { Cup } from '@/types/cup';
import { createWaterLog, deleteCup } from '@/lib/api';
import { BottleLogModal } from '@/components/BottleLogModal';

interface CupCardProps {
  cup: Cup;
  onLogSuccess?: (amountMl: number) => void;
  onDelete?: (cupId: number) => void;
}

// 今日の日付を取得
function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getStoredBottleLog(storageKey: string) {
  if (typeof window === 'undefined') return null;

  const value = localStorage.getItem(storageKey);
  if (!value) return null;

  try {
    const stored = JSON.parse(value);
    if (stored.date && typeof stored.logId === 'number') return stored;
  } catch {
    if (value === getTodayDateString()) return { date: value, logId: null };
  }

  return null;
}

const BOTTLE_LOG_CHANGE_EVENT = 'water-tracker-bottle-log-changed';

function subscribeToBottleLogChanges(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(BOTTLE_LOG_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(BOTTLE_LOG_CHANGE_EVENT, onStoreChange);
  };
}

export function CupCard({ cup, onLogSuccess, onDelete }: CupCardProps) {
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isBottleModalOpen, setIsBottleModalOpen] = useState(false);
  const isBottle = cup.type === 'bottle';
  const storageKey = `water-tracker-bottle-logged-${cup.id}`;

  const storedRecordToday = useSyncExternalStore(
    subscribeToBottleLogChanges,
    () => {
      if (!isBottle) return false;
      return getStoredBottleLog(storageKey)?.date === getTodayDateString();
    },
    () => false,
  );

  const recordedToday = storedRecordToday;

  const handleClick = async () => {
    if (loading || (isBottle && (recordedToday || isBottleModalOpen))) return;

    if (isBottle) {
      setIsBottleModalOpen(true);
      return;
    }

    await submitLog(cup.capacity_ml);
  };

  const submitLog = async (amountMl: number) => {
    setLoading(true);
    try {
      const createdLog = await createWaterLog({ amount_ml: amountMl });
      if (isBottle) {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            date: getTodayDateString(),
            logId: createdLog.id,
          }),
        );
        window.dispatchEvent(new Event(BOTTLE_LOG_CHANGE_EVENT));
        setIsBottleModalOpen(false);
      }
      onLogSuccess?.(amountMl);
    } catch (error) {
      console.error(error);
      alert('記録に失敗しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (deleting || !confirm(`「${cup.name}」を削除しますか？`)) return;

    setDeleting(true);
    try {
      await deleteCup(cup.id);
      onDelete?.(cup.id);
    } catch (error) {
      console.error(error);
      alert('容器の削除に失敗しました。もう一度お試しください。');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={handleClick}
          disabled={loading || deleting || (isBottle && recordedToday)}
          className={`w-full border rounded-lg p-4 bg-white flex flex-col justify-between items-center text-center transition-all ${
            isBottle && recordedToday
              ? 'cursor-default bg-slate-200 opacity-60'
              : 'cursor-pointer hover:bg-slate-200 active:scale-95'
          } ${loading || deleting ? 'opacity-50 pointer-events-none' : ''}`}
        >
          {/* 容器名と容量 */}
          <h3 className="font-bold text-gray-800 text-base truncate w-full">
            {cup.name}
          </h3>
          <p className="text-gray-500 font-medium">{cup.capacity_ml} ml</p>

          {/* 容器タイプラベル */}
          <span
            className={`mt-3 text-xs px-2.5 py-1 rounded-full font-semibold ${
              isBottle && recordedToday
                ? 'bg-slate-200 text-slate-600'
                : isBottle
                  ? 'bg-teal-200'
                  : 'bg-blue-200'
            }`}
          >
            {loading
              ? '記録中...'
              : isBottle && recordedToday
                ? '本日記録済み'
                : isBottle
                  ? '水筒 (1日1回)'
                  : 'コップ (ワンタップ)'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting || loading}
          aria-label={`${cup.name}を削除`}
          title="容器を削除"
          className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center text-slate-500 transition-colors hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="m19 6-1 14H6L5 6" />
            <path d="M10 11v5M14 11v5" />
          </svg>
        </button>
      </div>

      {isBottle && isBottleModalOpen && (
        <BottleLogModal
          cupName={cup.name}
          capacityMl={cup.capacity_ml}
          isOpen={isBottleModalOpen}
          submitting={loading}
          onClose={() => setIsBottleModalOpen(false)}
          onSubmit={submitLog}
        />
      )}
    </>
  );
}
