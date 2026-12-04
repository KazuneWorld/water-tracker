'use client';

import { useRef } from 'react';

interface DateStepperProps {
  selectedDate: string;
  today: string;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  onSelectDate: (date: string) => void;
}

function formatDateLabel(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number);
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

export function DateStepper({
  selectedDate,
  today,
  onPrevious,
  onNext,
  onToday,
  onSelectDate,
}: DateStepperProps) {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const isToday = selectedDate === today;

  const dateLabel = isToday ? '今日' : formatDateLabel(selectedDate);

  const openDatePicker = () => {
    const dateInput = dateInputRef.current;
    if (!dateInput) return;

    if (typeof dateInput.showPicker === 'function') {
      dateInput.showPicker();
      return;
    }

    dateInput.focus();
    dateInput.click();
  };

  return (
    <div className="mb-4">
      <div className="relative flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
        <button
          type="button"
          onClick={onPrevious}
          aria-label="前の日へ"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          ◀
        </button>

        <button
          type="button"
          onClick={openDatePicker}
          aria-label={`表示日を選択: ${dateLabel}`}
          className="rounded px-2 py-1 font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          {dateLabel}
        </button>
        <input
          ref={dateInputRef}
          type="date"
          value={selectedDate}
          max={today}
          aria-label="表示する日付を選択"
          onChange={(event) => {
            if (event.target.value) onSelectDate(event.target.value);
          }}
          tabIndex={-1}
          className="pointer-events-none absolute h-px w-px opacity-0"
        />

        <button
          type="button"
          onClick={onNext}
          disabled={isToday}
          aria-label="次の日へ"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-transparent"
        >
          ▶
        </button>
      </div>

      {!isToday && (
        <button
          type="button"
          onClick={onToday}
          className="mt-2 ml-auto block text-sm text-blue-600 underline underline-offset-2 hover:text-blue-700 cursor-pointer"
        >
          今日に戻る
        </button>
      )}
    </div>
  );
}
