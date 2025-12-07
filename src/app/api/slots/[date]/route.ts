// app/api/slots/[date]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { Slot } from '@/models/Slot';
import { authOptions } from '@/lib/auth';
import { normalizeDate } from '@/lib/slots-utils';

export async function GET(
  req: NextRequest,
  { params }: { params: { date: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const date = new Date(params.date);
    const normalizedDate = normalizeDate(date);

    const slots = await Slot.find({ date: normalizedDate })
      .sort({ slotIndex: 1 })
      .lean();

    return NextResponse.json({ slots }, { status: 200 });
  } catch (error) {
    console.error('Get slots error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch slots' },
      { status: 500 }
    );
  }
}
