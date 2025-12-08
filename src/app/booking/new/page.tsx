

import { Suspense } from "react";
import NewBookingClient from "./NewBookingClient"; // client component (has "use client")

export default function AdminBookingsPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          Loading bookings…
        </div>
      }
    >
      <NewBookingClient />
    </Suspense>
  );
}
