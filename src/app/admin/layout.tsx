// app/admin/layout.tsx
import ProtectedLayout from '@/components/layouts/protected-layout';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedLayout>{children}</ProtectedLayout>;
}
