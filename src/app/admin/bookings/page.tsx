// app/admin/bookings/page.tsx
import { Suspense } from "react";
import BookingsClient from "./BookingsClient"; // client component (has "use client")

export default function AdminBookingsPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          Loading bookings…
        </div>
      }
    >
      <BookingsClient />
    </Suspense>
  );
}
