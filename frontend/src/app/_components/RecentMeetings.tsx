import { CalendarClock, ChevronRight, FileText } from 'lucide-react';
import { EmptyHint } from '@/components/EmptyHint';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useSidebar } from '@/components/Sidebar/SidebarProvider';

const MAX_ITEMS = 5;

/** Latest meetings on the home screen (the backend returns them newest first). */
export function RecentMeetings() {
  const { t } = useTranslation();
  const router = useRouter();
  const { meetings, setCurrentMeeting } = useSidebar();

  return (
    <section className="mx-auto w-full max-w-2xl shrink-0 px-6 pb-10 pt-8">
      <h2 className="mb-3 px-1 text-xs font-semibold text-muted-foreground">{t('home.recent')}</h2>
      {meetings.length === 0 ? (
        <div className="surface-card">
          <EmptyHint icon={CalendarClock} title={t('home.noMeetingsTitle')} description={t('home.noMeetings')} />
        </div>
      ) : (
        <ul className="surface-card divide-y divide-border/60 overflow-hidden">
          {meetings.slice(0, MAX_ITEMS).map((meeting) => (
            <li key={meeting.id}>
              <button
                type="button"
                onClick={() => {
                  setCurrentMeeting(meeting);
                  router.push(`/meeting-details?id=${meeting.id}`);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
              >
                <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-ai" />
                <span className="flex-1 truncate">{meeting.title}</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
