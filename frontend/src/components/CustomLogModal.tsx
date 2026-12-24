'use client';

import { useState } from 'react';
import { createWaterLog } from '@/lib/api';

const MAX_AMOUNT_ML = 5000;

interface CustomLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (amountMl: number) => void;
}

export function CustomLogModal({
  isOpen,
  onClose,
  onSuccess,
}: CustomLogModalProps) {
  const [amountMl, setAmountMl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClose = () => {
    if (submitting) return;
    setAmountMl('');
    setErrorMessage(null);
    onClose();
  };

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const parsedAmountMl = Number(amountMl);
    if (
      !Number.isInteger(parsedAmountMl) ||
      parsedAmountMl < 1 ||
      parsedAmountMl > MAX_AMOUNT_ML
    ) {
      setErrorMessage(`摂取量は1〜${MAX_AMOUNT_ML}mlの整数で入力してください。`);
      return;
    }

    setSubmitting(true);
    try {
      await createWaterLog({ amount_ml: parsedAmountMl });
      onSuccess(parsedAmountMl);
      setAmountMl('');
      onClose();
    } catch {
      setErrorMessage('記録に失敗しました。もう一度お試しください。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="bg-white rounded-xl max-w-md w-full p-6 relative"
      >
        <h2 className="text-xl font-bold text-slate-800 mb-4">
          摂取量を入力
        </h2>

        {errorMessage && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="custom-log-amount"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              摂取量 (ml)
            </label>
            <input
              id="custom-log-amount"
              type="text"
              inputMode="numeric"
              autoFocus
              value={amountMl}
              onChange={(event) => {
                const value = event.target.value;
                if (value === '') {
                  setAmountMl('');
                  setErrorMessage(null);
                } else if (/^\d+$/.test(value) && Number(value) <= MAX_AMOUNT_ML) {
                  setAmountMl(value);
                  setErrorMessage(null);
                } else if (/^\d+$/.test(value)) {
                  setErrorMessage(`摂取量は${MAX_AMOUNT_ML}ml以下で入力してください。`);
                } else {
                  setErrorMessage('摂取量は数字で入力してください。');
                }
              }}
              disabled={submitting}
              placeholder="例: 500"
              className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-600 cursor-pointer hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 cursor-pointer hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-default"
            >
              {submitting ? '記録中...' : '記録する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
