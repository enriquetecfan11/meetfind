'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessagesSquare } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { navItemClass } from './Sidebar/NavItem';
import { useTranslation } from 'react-i18next'

export default function FeedbackLink({ isCollapsed }: { isCollapsed: boolean }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const isActive = pathname === '/feedback';
  const link = (
    <Link
      href="/feedback"
      replace={pathname === '/settings'}
      aria-label={t('feedbackLink.sendFeedback')}
      aria-current={isActive ? 'page' : undefined}
      className={navItemClass(isActive, isCollapsed)}
    >
      <MessagesSquare aria-hidden="true" className="h-4 w-4 shrink-0" />
      {!isCollapsed && <span className="truncate">{t('feedbackLink.sendFeedback')}</span>}
    </Link>
  );

  if (!isCollapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{t('feedbackLink.sendFeedback')}</TooltipContent>
    </Tooltip>
  );
}