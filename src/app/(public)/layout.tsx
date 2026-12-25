import DynamicNavbar from '@/components/DynamicNavbar';
import DynamicFooter from '@/components/DynamicFooter';
import { getThemeConfig, getFontStack } from '@/lib/theme';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const theme = await getThemeConfig();
  const fontUrl = theme.fontFamily !== 'system-ui'
    ? `https://fonts.googleapis.com/css2?family=${encodeURIComponent(theme.fontFamily)}:wght@400;500;600;700;800&display=swap`
    : null;

  return (
    <div className="min-h-screen grid grid-rows-[auto_1fr_auto]" style={{ fontFamily: getFontStack(theme.fontFamily) }}>
      {fontUrl && <link rel="stylesheet" href={fontUrl} />}
      <DynamicNavbar />
      <main className='pt-[78px]'>{children}</main>
      <DynamicFooter />
    </div>
  );
}