import dayjs from 'dayjs';

export function formatMoney(amount: number, unit: string = '¥'): string {
  if (!isFinite(amount)) {
    return `${unit}0`;
  }
  const formatted = Math.abs(amount) >= 100000000
    ? (amount / 100000000).toFixed(2) + '亿'
    : Math.abs(amount) >= 10000
      ? (amount / 10000).toFixed(2) + '万'
      : amount.toFixed(2);
  return `${unit}${formatted}`;
}

export function formatPercent(value: number, decimals: number = 2): string {
  if (!isFinite(value)) {
    return `0.${'0'.repeat(decimals)}%`;
  }
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDate(dateStr: string, format: string = 'YYYY-MM-DD'): string {
  if (!dateStr) {
    return '';
  }
  const date = dayjs(dateStr);
  if (!date.isValid()) {
    return '';
  }
  return date.format(format);
}

export function formatNumber(num: number, decimals: number = 2): string {
  if (!isFinite(num)) {
    return '0';
  }
  return num.toFixed(decimals);
}

export function formatThousands(num: number): string {
  if (!isFinite(num)) {
    return '0';
  }
  return num.toLocaleString('zh-CN');
}

export function formatDays(days: number): string {
  if (!isFinite(days) || days < 0) {
    return '0天';
  }
  if (days === 0) {
    return '今天';
  }
  if (days === 1) {
    return '1天';
  }
  if (days < 30) {
    return `${days}天`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    return remainingDays > 0 ? `${months}个月${remainingDays}天` : `${months}个月`;
  }
  const years = Math.floor(days / 365);
  const remainingMonths = Math.floor((days % 365) / 30);
  return remainingMonths > 0 ? `${years}年${remainingMonths}个月` : `${years}年`;
}
