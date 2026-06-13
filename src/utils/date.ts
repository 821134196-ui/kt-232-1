import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek);

export function getWeekRange(date: dayjs.Dayjs = dayjs()): { start: string; end: string } {
  const start = date.startOf('week').format('YYYY-MM-DD');
  const end = date.endOf('week').format('YYYY-MM-DD');
  return { start, end };
}

export function getMonthRange(date: dayjs.Dayjs = dayjs()): { start: string; end: string } {
  const start = date.startOf('month').format('YYYY-MM-DD');
  const end = date.endOf('month').format('YYYY-MM-DD');
  return { start, end };
}

export function getRecentWeeks(
  count: number
): Array<{ start: string; end: string; label: string }> {
  const result: Array<{ start: string; end: string; label: string }> = [];
  const now = dayjs();

  for (let i = 0; i < count; i++) {
    const weekStart = now.subtract(i, 'week').startOf('week');
    const weekEnd = weekStart.endOf('week');
    result.push({
      start: weekStart.format('YYYY-MM-DD'),
      end: weekEnd.format('YYYY-MM-DD'),
      label: `第${weekStart.isoWeek()}周(${weekStart.format('MM/DD')}-${weekEnd.format('MM/DD')})`,
    });
  }

  return result.reverse();
}

export function getRecentMonths(
  count: number
): Array<{ start: string; end: string; label: string }> {
  const result: Array<{ start: string; end: string; label: string }> = [];
  const now = dayjs();

  for (let i = 0; i < count; i++) {
    const monthDate = now.subtract(i, 'month');
    const monthStart = monthDate.startOf('month');
    const monthEnd = monthDate.endOf('month');
    result.push({
      start: monthStart.format('YYYY-MM-DD'),
      end: monthEnd.format('YYYY-MM-DD'),
      label: monthDate.format('YYYY年MM月'),
    });
  }

  return result.reverse();
}

export function isInRange(date: string, start: string, end: string): boolean {
  const d = dayjs(date);
  const s = dayjs(start);
  const e = dayjs(end);

  if (!d.isValid() || !s.isValid() || !e.isValid()) {
    return false;
  }

  return (d.isAfter(s) || d.isSame(s, 'day')) && (d.isBefore(e) || d.isSame(e, 'day'));
}

export function diffDays(date1: string, date2: string): number {
  const d1 = dayjs(date1);
  const d2 = dayjs(date2);

  if (!d1.isValid() || !d2.isValid()) {
    return 0;
  }

  return Math.abs(d1.diff(d2, 'day'));
}

export function getMonthLabel(dateStr: string): string {
  const date = dayjs(dateStr);
  if (!date.isValid()) {
    return '';
  }
  return date.format('YYYY年MM月');
}

export function getWeekLabel(dateStr: string): string {
  const date = dayjs(dateStr);
  if (!date.isValid()) {
    return '';
  }
  const weekStart = date.startOf('week');
  const weekEnd = date.endOf('week');
  return `第${weekStart.isoWeek()}周(${weekStart.format('MM/DD')}-${weekEnd.format('MM/DD')})`;
}
