// app/my-bookings/layout.tsx
import ProtectedLayout from '@/components/layouts/protected-layout';

export default function MyBookingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedLayout>{children}</ProtectedLayout>;
}
