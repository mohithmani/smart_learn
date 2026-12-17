import { useEffect, useState } from 'react';
import { Card, CardContent } from './Card.js';

interface ActivityHeatmapCardProps {
  unitLabel: string;
  dates: string[];
  yearLabel?: string;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getSquareColor(count: number): string {
  if (count <= 0) return '#EBEDF0';
  if (count === 1) return '#9BE9A8';
  if (count === 2) return '#40C463';
  if (count === 3) return '#30A14E';
  return '#216E39';
}

export function ActivityHeatmapCard({ unitLabel, dates }: ActivityHeatmapCardProps) {
  const [nowTime, setNowTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = new Date(nowTime);
  today.setHours(0, 0, 0, 0);

  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 364);

  const countsByDay = new Map<string, number>();
  for (const iso of dates) {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) continue;
    parsed.setHours(0, 0, 0, 0);
    if (parsed >= startDate && parsed <= today) {
      const key = toDateKey(parsed);
      countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    }
  }

  let totalCount = 0;
  let totalActiveDays = 0;
  let maxStreak = 0;
  let currentStreak = 0;

  // Build month blocks over the past 12 months
  const months: Array<{
    key: string;
    label: string;
    weeks: Array<Array<{ key: string; count: number } | null>>;
  }> = [];

  let monthCursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const endMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  while (monthCursor <= endMonth) {
    const y = monthCursor.getFullYear();
    const m = monthCursor.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const weeks: Array<Array<{ key: string; count: number } | null>> = [];
    let currentWeek: Array<{ key: string; count: number } | null> = Array(7).fill(null);

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(y, m, day);
      if (d < startDate || d > today) {
        if (d.getDay() === 6 && currentWeek.some((cell) => cell !== null)) {
          weeks.push(currentWeek);
          currentWeek = Array(7).fill(null);
        }
        continue;
      }

      const key = toDateKey(d);
      const count = countsByDay.get(key) ?? 0;
      totalCount += count;
      if (count > 0) {
        totalActiveDays += 1;
        currentStreak += 1;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }

      currentWeek[d.getDay()] = { key, count };
      if (d.getDay() === 6) {
        weeks.push(currentWeek);
        currentWeek = Array(7).fill(null);
      }
    }

    if (currentWeek.some((cell) => cell !== null)) {
      weeks.push(currentWeek);
    }

    if (weeks.length > 0) {
      months.push({
        key: `${y}-${m}`,
        label: MONTH_NAMES[m] ?? '',
        weeks,
      });
    }

    monthCursor = new Date(y, m + 1, 1);
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-base font-bold text-[#1E2422]">
              <span className="text-lg">{totalCount}</span> {unitLabel} in the past one year
            </p>
            <p className="text-xs text-[#5E6562]">
              Total active days: <strong className="text-[#1E2422]">{totalActiveDays}</strong>
              <span className="mx-3">&middot;</span>
              All-time max streak: <strong className="text-[#1E2422]">{maxStreak}</strong>
            </p>
          </div>
          <span className="rounded-lg border border-[#DFDDD7] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#5E6562]">
            {nowTime.toLocaleString()}
          </span>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex items-start gap-2.5">
            {months.map((month) => (
              <div key={month.key} className="flex flex-col items-center gap-1.5">
                <div className="flex gap-1">
                  {month.weeks.map((week, wIdx) => (
                    <div key={`${month.key}-w-${wIdx}`} className="flex flex-col gap-1">
                      {week.map((cell, dIdx) =>
                        cell ? (
                          <div
                            key={cell.key}
                            title={`${cell.key}: ${cell.count} ${unitLabel}`}
                            style={{ backgroundColor: getSquareColor(cell.count) }}
                            className="h-2.5 w-2.5 rounded-[2px]"
                          />
                        ) : (
                          <div key={`${month.key}-empty-${wIdx}-${dIdx}`} className="h-2.5 w-2.5" />
                        ),
                      )}
                    </div>
                  ))}
                </div>
                <span className="text-[11px] font-medium text-[#7A6155]">{month.label}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
