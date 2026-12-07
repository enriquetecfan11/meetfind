import type { LucideIcon } from 'lucide-react';

interface EmptyHintProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Smaller version for narrow places such as the sidebar. */
  compact?: boolean;
}

/** Shared empty state: icon, short title and one line of explanation. */
export function EmptyHint({ icon: Icon, title, description, compact = false }: EmptyHintProps) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'gap-2 px-3 py-6' : 'gap-3 px-6 py-8'}`}>
      <span className={`flex items-center justify-center rounded-full bg-muted text-muted-foreground ${compact ? 'h-8 w-8' : 'h-11 w-11'}`}>
        <Icon aria-hidden="true" className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
      </span>
      <div className="space-y-1">
        <p className={`font-medium text-foreground ${compact ? 'text-xs' : 'text-sm'}`}>{title}</p>
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
