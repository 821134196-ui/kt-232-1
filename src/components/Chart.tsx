import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { cn } from '@/lib/utils';

interface ChartProps {
  option: any;
  className?: string;
  style?: React.CSSProperties;
  height?: number | string;
  onEvents?: Record<string, (params: unknown) => void>;
}

export default function Chart({
  option,
  className,
  style,
  height = 300,
  onEvents,
}: ChartProps) {
  const defaultOption: any = {
    color: ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6'],
    grid: {
      left: 40,
      right: 20,
      top: 40,
      bottom: 30,
      containLabel: true,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: 'rgba(15, 23, 42, 1)',
      textStyle: { color: '#f8fafc', fontSize: 12 },
      axisPointer: {
        lineStyle: { color: '#cbd5e1', type: 'dashed' },
      },
    },
    textStyle: {
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      color: '#64748b',
    },
  };

  const mergedOption: any = {
    ...defaultOption,
    ...option,
    grid: {
      ...defaultOption.grid,
      ...(option.grid || {}),
    },
    tooltip: {
      ...defaultOption.tooltip,
      ...(option.tooltip || {}),
    },
  };

  return (
    <ReactECharts
      option={mergedOption}
      className={cn('w-full', className)}
      style={{ height, width: '100%', ...style }}
      notMerge
      lazyUpdate
      onEvents={onEvents}
    />
  );
}
