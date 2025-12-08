"use client";

import React, { useMemo, useState } from "react";

type CalendarProps = {
  selected: Date | null;
  onSelect: (date: Date) => void;
  disabled?: (date: Date) => boolean;
  className?: string;
};

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function addMonths(d: Date, months: number) {
  const nd = new Date(d.getFullYear(), d.getMonth() + months, 1);
  return nd;
}

function isSameDay(a: Date | null, b: Date | null) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function Calendarr({
  selected,
  onSelect,
  disabled,
  className = "",
}: CalendarProps) {
  // internal view month (keeps UI stable) - initialize to selected or today
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const initial = selected ? new Date(selected) : today;
  const [viewDate, setViewDate] = useState<Date>(
    new Date(initial.getFullYear(), initial.getMonth(), 1)
  );

  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(viewDate);

  // build an array of dates to render (starts on Sunday)
  const dates = useMemo(() => {
    const firstDayIndex = monthStart.getDay(); // 0..6
    const startRender = new Date(monthStart);
    startRender.setDate(monthStart.getDate() - firstDayIndex);

    const result: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startRender);
      d.setDate(startRender.getDate() + i);
      d.setHours(0, 0, 0, 0);
      result.push(d);
    }
    return result;
  }, [viewDate]);

  const isDisabled = (d: Date) => {
    if (disabled) return disabled(d);
    // default: disable dates before today
    return d < today;
  };

  function handlePrev() {
    setViewDate((v) => addMonths(v, -1));
  }
  function handleNext() {
    setViewDate((v) => addMonths(v, 1));
  }

  return (
    <div className={`w-full max-w-md p-2 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous month"
          className="p-1 rounded hover:bg-gray-100"
        >
          ‹
        </button>

        <div className="text-sm font-medium">
          {viewDate.toLocaleString(undefined, { month: "long" })} {" "}
          {viewDate.getFullYear()}
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next month"
          className="p-1 rounded hover:bg-gray-100"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-xs text-center text-gray-500">
        {WEEK_DAYS.map((wd) => (
          <div key={wd} className="py-1">
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 mt-2">
        {dates.map((d) => {
          const inCurrentMonth = d.getMonth() === viewDate.getMonth();
          const selectedDay = isSameDay(selected, d);
          const disabledDay = isDisabled(d);

          let baseClasses =
            "cursor-pointer select-none rounded-md py-2 text-sm leading-5 ";

          if (!inCurrentMonth) baseClasses += "text-gray-400 opacity-70 ";
          if (disabledDay) baseClasses += "cursor-not-allowed text-gray-300 ";
          if (selectedDay)
            baseClasses +=
              "bg-blue-600 text-white shadow-md border-blue-700 ";
          else baseClasses += "hover:bg-gray-100 ";

          // special styling for today
          const isToday = isSameDay(d, today);

          return (
            <button
              key={d.toISOString()}
              type="button"
              onClick={() => !disabledDay && onSelect(new Date(d))}
              disabled={disabledDay}
              aria-current={isToday ? "date" : undefined}
              className={baseClasses}
            >
              <div className="flex items-center justify-center">
                <span className={selectedDay ? "font-semibold" : ""}>
                  {d.getDate()}
                </span>
                {isToday && !selectedDay && (
                  <span className="sr-only">(today)</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Example usage ----------
//
// import Calendar from './CustomCalendar';
// function Parent() {
//   const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
//   return (

//   );
// }
