import React from 'react';

export interface TimelineEntryProps {
  year: string;
  title: string;
  description: string;
  isLast?: boolean;
}

function TimelineEntry({ year, title, description, isLast }: TimelineEntryProps) {
  return (
    <div className="relative flex items-start gap-4">
      {/* Dot column — appears on the right in RTL due to flex reversal */}
      <div className="relative flex flex-col items-center self-stretch">
        <div className="w-3 h-3 rounded-full bg-accent ring-4 ring-bg z-10 flex-shrink-0" />
        {!isLast && (
          <div className="absolute top-3 bottom-0 w-0.5 bg-accent/30" />
        )}
      </div>
      {/* Content */}
      <div className="flex-1 pb-8">
        <p className="text-sm font-bold text-accent mb-1">{year}</p>
        <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
        <p className="text-sm text-text-secondary leading-relaxed mt-1">{description}</p>
      </div>
    </div>
  );
}

export { TimelineEntry };
