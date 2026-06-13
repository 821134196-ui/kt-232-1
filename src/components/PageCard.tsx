import { Card, Spin } from 'antd';
import type { CardProps } from 'antd';
import { cn } from '@/lib/utils';
import React from 'react';

interface PageCardProps extends CardProps {
  title?: React.ReactNode;
  extra?: React.ReactNode;
  loading?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export default function PageCard({
  title,
  extra,
  loading,
  className,
  bodyClassName,
  children,
  ...props
}: PageCardProps) {
  return (
    <Card
      className={cn('border-slate-200 shadow-sm', className)}
      styles={{
        header: {
          padding: '16px 20px',
          borderBottom: loading ? 'none' : '1px solid #f1f5f9',
        },
        body: { padding: loading ? '20px' : 0 },
      }}
      title={
        title && (
          <div className="flex items-center justify-between w-full gap-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 bg-indigo-500 rounded-full" />
              <span className="text-base font-semibold text-slate-800">{title}</span>
            </div>
            {extra}
          </div>
        )
      }
      {...props}
    >
      <div className={cn('p-5', loading && 'flex items-center justify-center min-h-[200px]', bodyClassName)}>
        {loading ? <Spin size="large" /> : children}
      </div>
    </Card>
  );
}
