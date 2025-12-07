// app/layout.tsx
import { Toaster } from "@/components/ui/sonner"
import NextAuthProvider from "@/components/providers/session-provider"
import "./globals.css"
import Navbar from "@/components/Navbar"

export const metadata = {
  title: "Service Scheduling",
  description: "Photography and Videography Booking System",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <NextAuthProvider>
          {children}
          <Toaster />
        </NextAuthProvider>
      </body>
    </html>
  )
}
