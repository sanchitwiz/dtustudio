// app/booking/layout.tsx
import ProtectedLayout from '@/components/layouts/protected-layout';

export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedLayout>{children}</ProtectedLayout>;
}
