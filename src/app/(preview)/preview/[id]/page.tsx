// Bare page content with no admin chrome (sidebar/banner) — this is the iframe
// `src` target for the device-preview toggle in /admin/pages/[id]/preview.
// Loading it as a real iframe navigation (rather than shrinking a div) means
// Tailwind's sm:/md:/lg: breakpoints actually re-trigger when the iframe is
// resized, matching how BrixCMS.Open's Preview.cshtml ?frame=1 works.
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { COOKIE_NAME, getUserFromToken } from '@/lib/auth';
import { loadPreviewPage, PagePreviewContent } from '@/components/admin/PagePreviewContent';

export default async function PreviewFramePage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const user = await getUserFromToken(cookieStore.get(COOKIE_NAME)?.value);
  if (!user) redirect('/login');

  const { id } = await params;
  const page = await loadPreviewPage(id);
  if (!page) return notFound();

  return <PagePreviewContent page={page} />;
}
