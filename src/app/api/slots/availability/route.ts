// app/api/slots/availability/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { getSlotAvailability } from '@/lib/slots-utils';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log("🎯 API is called");
    
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date'); // "2025-12-08"

    console.log('📅 Received date parameter:', dateParam);

    if (!dateParam) {
      return NextResponse.json(
        { error: 'Date parameter is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Pass the date string directly
    const slotAvailability = await getSlotAvailability(dateParam);

    console.log('✅ Slot availability result:', slotAvailability);
    
    return NextResponse.json({ slots: slotAvailability }, { status: 200 });
  } catch (error) {
    console.error('❌ Get slot availability error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch slot availability' },
      { status: 500 }
    );
  }
}
