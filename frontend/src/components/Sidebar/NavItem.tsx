import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

export function navItemClass(active: boolean, collapsed: boolean) {
  return [
    'flex items-center rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    collapsed ? 'h-9 w-9 justify-center' : 'h-8 w-full gap-2.5 px-2.5',
    active ? 'bg-primary/15 font-medium text-blue-700' : 'text-gray-600 hover:bg-gray-200/60 hover:text-gray-900',
  ].join(' ');
}

interface NavItemProps {
  icon: LucideIcon;
  label: string;
  collapsed: boolean;
  active?: boolean;
  /** Shows the pulsing "recording" dot. */
  recording?: boolean;
  onClick: () => void;
}

export function NavItem({ icon: Icon, label, collapsed, active = false, recording = false, onClick }: NavItemProps) {
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={`relative ${navItemClass(active, collapsed)}`}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="flex-1 truncate text-left">{label}</span>}
      {recording && (
        <span
          aria-hidden="true"
          className={`h-2 w-2 animate-pulse rounded-full bg-record ${collapsed ? 'absolute right-1.5 top-1.5' : ''}`}
        />
      )}
    </button>
  );

  if (!collapsed) return button;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
