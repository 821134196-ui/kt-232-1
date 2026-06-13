export function calcRate(
  numerator: number,
  denominator: number,
  defaultVal: number = 0
): number {
  if (!isFinite(numerator) || !isFinite(denominator) || denominator === 0) {
    return defaultVal;
  }
  return numerator / denominator;
}

export function calcGrowthRate(current: number, previous: number): number {
  if (!isFinite(current) || !isFinite(previous) || previous === 0) {
    return 0;
  }
  return (current - previous) / previous;
}

export function calcMovingAverage(
  data: Array<{ value: number }>,
  window: number
): number[] {
  if (!Array.isArray(data) || data.length === 0 || window <= 0) {
    return [];
  }

  const result: number[] = [];
  const values = data.map((d) => d.value);

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const subset = values.slice(start, i + 1);
    const validValues = subset.filter((v) => isFinite(v));

    if (validValues.length === 0) {
      result.push(0);
    } else {
      const sum = validValues.reduce((acc, v) => acc + v, 0);
      result.push(sum / validValues.length);
    }
  }

  return result;
}

export function calcMedian(values: number[]): number {
  if (!Array.isArray(values) || values.length === 0) {
    return 0;
  }

  const validValues = values.filter((v) => isFinite(v)).sort((a, b) => a - b);

  if (validValues.length === 0) {
    return 0;
  }

  const mid = Math.floor(validValues.length / 2);

  if (validValues.length % 2 === 0) {
    return (validValues[mid - 1] + validValues[mid]) / 2;
  }

  return validValues[mid];
}

export function groupBy<T, K extends keyof T>(
  items: T[],
  key: K
): Record<string, T[]> {
  if (!Array.isArray(items)) {
    return {};
  }

  return items.reduce((acc, item) => {
    const groupKey = String(item[key]);
    if (!acc[groupKey]) {
      acc[groupKey] = [];
    }
    acc[groupKey].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export function sumBy<T>(items: T[], key: keyof T): number {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  return items.reduce((sum, item) => {
    const value = item[key];
    if (typeof value === 'number' && isFinite(value)) {
      return sum + value;
    }
    return sum;
  }, 0);
}

export function avgBy<T>(items: T[], key: keyof T): number {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  const validItems = items.filter((item) => {
    const value = item[key];
    return typeof value === 'number' && isFinite(value);
  });

  if (validItems.length === 0) {
    return 0;
  }

  const sum = validItems.reduce((acc, item) => acc + (item[key] as unknown as number), 0);
  return sum / validItems.length;
}

export function quantile(values: number[], q: number): number {
  if (!Array.isArray(values) || values.length === 0) {
    return 0;
  }

  if (q < 0 || q > 1) {
    throw new Error('分位数必须在 0 到 1 之间');
  }

  const validValues = values.filter((v) => isFinite(v)).sort((a, b) => a - b);

  if (validValues.length === 0) {
    return 0;
  }

  if (q === 0) {
    return validValues[0];
  }

  if (q === 1) {
    return validValues[validValues.length - 1];
  }

  const position = (validValues.length - 1) * q;
  const lowerIndex = Math.floor(position);
  const upperIndex = lowerIndex + 1;
  const weight = position - lowerIndex;

  if (upperIndex >= validValues.length) {
    return validValues[lowerIndex];
  }

  return validValues[lowerIndex] * (1 - weight) + validValues[upperIndex] * weight;
}
