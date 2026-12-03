'use client';

interface DateStepperProps {
  selectedDate: string;
  today: string;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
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
}: DateStepperProps) {
  const isToday = selectedDate === today;

  const shiftDate = (dateString: string, days: number): string => {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };

  const isYesterday = selectedDate === shiftDate(today, -1);
  const dateLabel = isToday
    ? `今日 (${formatDateLabel(selectedDate)})`
    : isYesterday
      ? `昨日 (${formatDateLabel(selectedDate).slice(5)})`
      : formatDateLabel(selectedDate);

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
        <button
          type="button"
          onClick={onPrevious}
          aria-label="前の日へ"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          ◀
        </button>

        <span className="font-semibold text-slate-800">{dateLabel}</span>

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
          className="mt-2 ml-auto block text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
        >
          今日に戻る
        </button>
      )}
    </div>
  );
}
