// Server component — runs on the server before ANY content is sent to browser.
// Reads the auth cookie and redirects to /login if missing or invalid.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE_NAME, getUserFromToken } from '@/lib/auth';
import AdminSidebar from './AdminSidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  // Checks the signature, that the user still exists and that the password has
  // not changed since this session was opened.
  const user = await getUserFromToken(cookieStore.get(COOKIE_NAME)?.value).catch(() => null);
  if (!user) redirect('/login');

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main id="main-wrapper" className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
