// app/preview/layout.tsx
import ProtectedLayout from '@/components/layouts/protected-layout';

export default function PreviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedLayout>{children}</ProtectedLayout>;
}
