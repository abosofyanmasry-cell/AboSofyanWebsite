import { Card, ImageWithFallback } from '@/components/ui';

export interface InstructorCardProps {
  name: string;
  avatar: string;
  title: string;
  bio: string;
  stats?: { label: string; value: string }[];
}

function InstructorCard({ name, avatar, title, bio, stats }: InstructorCardProps) {
  return (
    <Card className="rounded-[var(--radius-lg)] p-6">
      <div className="flex flex-row gap-4">
        <div className="relative w-16 h-16 rounded-full overflow-hidden shrink-0">
          <ImageWithFallback
            src={avatar}
            alt={name}
            fill
            className="object-cover"
            sizes="64px"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-text-primary">{name}</p>
          <p className="text-sm text-text-muted">{title}</p>
          <p className="text-sm text-text-secondary mt-2">{bio}</p>
          {stats && stats.length > 0 && (
            <div className="flex flex-row gap-4 mt-4 pt-4 border-t border-glass-white-8">
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-lg font-bold text-accent">{stat.value}</p>
                  <p className="text-xs text-text-muted">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

export { InstructorCard };
