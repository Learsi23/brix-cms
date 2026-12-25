// Page history — equivalent to PageVersionsController/Index.cshtml in .NET.
// Lists snapshots taken automatically on every publish and lets the admin
// roll a page back to one of them.
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { listPageVersions } from '@/lib/page-versions';
import RestoreButton from './RestoreButton';

export default async function PageHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const page = await prisma.page.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!page) return notFound();

  const versions = await listPageVersions(id);

  return (
    <div className="p-6 max-w-[900px] mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            🕒 History — {page.title}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            A snapshot is saved automatically every time this page is published.
            Restoring saves your current version first, so you can always undo an undo.
          </p>
        </div>
        <a href={`/admin/pages/${page.id}/edit`} className="ml-auto text-sm font-semibold text-slate-500 hover:text-violet-600">
          ← Back to editor
        </a>
      </div>

      {versions.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center text-slate-400">
          No history yet — it starts recording the next time you publish this page.
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-100">
          {versions.map(v => {
            const blockCount = (() => {
              try { return JSON.parse(v.blocksJson || '[]').length; } catch { return 0; }
            })();
            return (
              <div key={v.id} className="p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-700 text-sm">
                    {new Date(v.createdAt).toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {v.label} · {v.title} · {blockCount} block(s)
                    {v.createdByEmail && <span> · {v.createdByEmail}</span>}
                  </div>
                </div>
                <RestoreButton pageId={page.id} versionId={v.id} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id }, select: { title: true } });
  return { title: `History — ${page?.title ?? 'Page'}` };
}
