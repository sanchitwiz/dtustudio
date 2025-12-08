// app/api/slots/[date]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import connectDB from "@/lib/db";
import { Slot } from "@/models/Slot";
import { authOptions } from "@/lib/auth";
import { normalizeDate } from "@/lib/slots-utils";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ date: string }> } // <-- note Promise<>
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Await params to match Next.js types
    const { date } = await params;

    // Basic validation for date param
    if (!date) {
      return NextResponse.json({ error: "Missing date parameter" }, { status: 400 });
    }

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ error: "Invalid date parameter" }, { status: 400 });
    }

    await connectDB();

    const normalizedDate = normalizeDate(parsed);

    const slots = await Slot.find({ date: normalizedDate }).sort({ slotIndex: 1 }).lean();

    return NextResponse.json({ slots }, { status: 200 });
  } catch (error) {
    console.error("Get slots error:", error);
    return NextResponse.json({ error: "Failed to fetch slots" }, { status: 500 });
  }
}
