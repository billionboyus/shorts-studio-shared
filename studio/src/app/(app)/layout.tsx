/** The signed-in app shell: sidebar navigation around every app page. */
import {AppShell} from '@/components/shell/AppShell';
import {classicStudioUrl} from '@/config/env';
import {requirePageUser} from '@/lib/auth-guard';
import {libraryTotals} from '@/services/library.service';

export default async function AppLayout({children}: {children: React.ReactNode}) {
  await requirePageUser();
  const totals = await libraryTotals();
  return (
    <AppShell classicUrl={classicStudioUrl()} totals={totals}>
      {children}
    </AppShell>
  );
}
