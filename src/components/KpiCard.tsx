import { Card, Progress, Tag } from 'antd';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMoney, formatPercent, formatNumber } from '@/utils/format';

interface KPICardProps {
  title: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  subValue?: string;
  trend?: number;
  trendLabel?: string;
  progress?: number;
  progressLabel?: string;
  icon?: React.ReactNode;
  color?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
  loading?: boolean;
  className?: string;
  formatType?: 'money' | 'percent' | 'number' | 'days' | 'text';
  decimals?: number;
}

const colorMap = {
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', icon: 'bg-indigo-500', progress: '#6366f1' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'bg-emerald-500', progress: '#10b981' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600', icon: 'bg-amber-500', progress: '#f59e0b' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-600', icon: 'bg-rose-500', progress: '#f43f5e' },
  sky: { bg: 'bg-sky-50', text: 'text-sky-600', icon: 'bg-sky-500', progress: '#0ea5e9' },
  violet: { bg: 'bg-violet-50', text: 'text-violet-600', icon: 'bg-violet-500', progress: '#8b5cf6' },
};

export default function KPICard({
  title,
  value,
  prefix,
  suffix,
  subValue,
  trend,
  trendLabel = '较上周',
  progress,
  progressLabel,
  icon,
  color = 'indigo',
  loading,
  className,
  formatType = 'number',
  decimals,
}: KPICardProps) {
  const colors = colorMap[color];

  const displayValue =
    typeof value === 'string'
      ? value
      : formatType === 'money'
      ? formatMoney(value)
      : formatType === 'percent'
      ? formatPercent(value, decimals)
      : formatType === 'days'
      ? `${value}天`
      : value.toLocaleString('zh-CN', {
          minimumFractionDigits: decimals || 0,
          maximumFractionDigits: decimals || 0,
        });

  return (
    <Card
      loading={loading}
      className={cn(
        'overflow-hidden border-slate-200 hover:shadow-md transition-shadow duration-200',
        className
      )}
      styles={{ body: { padding: '20px' } }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="text-sm text-slate-500 font-medium mb-1 truncate">{title}</div>
          <div className="flex items-baseline gap-1 mb-2">
            {prefix && <span className="text-slate-500 text-lg">{prefix}</span>}
            <span
              className={cn('text-2xl font-bold tracking-tight', colors.text)}
              title={typeof value === 'number' ? value.toString() : value}
            >
              {displayValue}
            </span>
            {suffix && <span className="text-slate-500 text-sm ml-0.5">{suffix}</span>}
          </div>

          {(trend !== undefined || subValue) && (
            <div className="flex items-center gap-2 text-xs">
              {trend !== undefined && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-medium',
                    trend > 0
                      ? 'text-emerald-600'
                      : trend < 0
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  )}
                >
                  {trend > 0 ? (
                    <ArrowUpRight size={12} />
                  ) : trend < 0 ? (
                    <ArrowDownRight size={12} />
                  ) : (
                    <Minus size={12} />
                  )}
                  {Math.abs(trend * 100).toFixed(1)}%
                </span>
              )}
              {trendLabel && trend !== undefined && (
                <span className="text-slate-400">{trendLabel}</span>
              )}
              {subValue && <span className="text-slate-500">{subValue}</span>}
            </div>
          )}

          {progress !== undefined && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>{progressLabel || '目标完成度'}</span>
                <span className="font-medium">{formatPercent(progress, 0)}</span>
              </div>
              <Progress
                percent={Math.min(progress * 100, 100)}
                showInfo={false}
                size="small"
                strokeColor={colors.progress}
                trailColor="#e2e8f0"
              />
            </div>
          )}
        </div>

        {icon && (
          <div
            className={cn(
              'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ml-3',
              colors.icon,
              'shadow-sm'
            )}
          >
            <span className="text-white">{icon}</span>
          </div>
        )}
      </div>
    </Card>
  );
}
