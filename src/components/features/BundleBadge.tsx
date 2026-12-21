import { Badge } from '@/components/ui';

export interface BundleBadgeProps {
  courseCount: number;
  savingsPercent: number;
}

function BundleBadge({ courseCount, savingsPercent }: BundleBadgeProps) {
  return (
    <div className="flex flex-row gap-2">
      <Badge variant="outline" size="sm">{courseCount} دورات</Badge>
      <Badge variant="success" size="sm">وفر {savingsPercent}%</Badge>
    </div>
  );
}

export { BundleBadge };
