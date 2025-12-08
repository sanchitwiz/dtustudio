// app/api/bookings/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import { authOptions } from "@/lib/auth";
import {
  checkConsecutiveSlotsAvailability,
  generateBookingId,
} from "@/lib/slots-utils";
import { getBookingModel } from "@/models/Booking";

const Booking = getBookingModel();

const bookingSchema = z.object({
  eventName: z.string().min(1, "Event name is required"),

  // Optional speakers/awareness
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(),
  awarenessEvent: z.string().optional(),

  // Requirements (exact structure expected)
  requirements: z.object({
    photography: z.boolean(),
    videography: z.boolean(),
    editingHighlights: z.boolean(),
    editingFull: z.boolean(),
  }),

  // Contact
  contactEmail: z.string().email("Invalid email address"),
  contactPhone: z.string().min(6, "Invalid phone number"),

  // Permissions
  permissionForSocialMedia: z.boolean(),
  copyrightRestrictions: z.string().optional(),

  // Requester
  requesterName: z.string().min(1, "Requester name is required"),
  requesterDepartment: z.string().min(1, "Department is required"),
  requesterEmail: z.string().email().optional(),

  // Slot / time info (match front-end payload)
  eventDate: z.string().min(1, "Event date is required"), // ISO string
  eventStartTime: z.string().min(1, "Event start time is required"), // "HH:MM"
  eventEndTime: z.string().min(1, "Event end time is required"), // "HH:MM"
  startSlotIndex: z.number().int().min(0),
  durationInHours: z.number().int().min(1).max(24),
});


export async function POST(req: NextRequest) {
  // parse JSON early so we can return clear "invalid json" errors
  let rawBody: any;
  try {
    rawBody = await req.json();
  } catch (err: any) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // validate payload shape first (no DB connection required yet)
  const parseResult = bookingSchema.safeParse(rawBody);
  if (!parseResult.success) {
    // return structured validation errors
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parseResult.error,
      },
      { status: 400 }
    );
  }
  const data = parseResult.data;

  // require at least one service
  if (!data.requirements.photography && !data.requirements.videography) {
    return NextResponse.json(
      { error: "Please select at least one service (photography or videography)" },
      { status: 400 }
    );
  }

  // connect DB before creating sessions
  try {
    await connectDB();
  } catch (err: any) {
    console.error("DB connection error:", err);
    return NextResponse.json({ error: "Failed to connect to DB" }, { status: 500 });
  }

  // start mongoose session after DB connection
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();

  try {
    const userSession = await getServerSession(authOptions);

    if (!userSession?.user?.id) {
      await mongoSession.abortTransaction();
      mongoSession.endSession();
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // check availability (ensure the helper expects a Date)
    const bookingDate = new Date(data.eventDate);
    const availability = await checkConsecutiveSlotsAvailability(
      bookingDate,
      data.startSlotIndex,
      data.durationInHours,
      data.requirements.photography,
      data.requirements.videography
    );

    if (!availability.available) {
      await mongoSession.abortTransaction();
      mongoSession.endSession();
      return NextResponse.json(
        { error: availability.reason || "Requested slots not available" },
        { status: 400 }
      );
    }

    // generate ID and normalize stored bookingDate (midnight)
    const bookingId = generateBookingId();

    // construct booking document (fields you want stored)
    const bookingDoc = {
      id: bookingId,
      bookingDate: bookingDate,
      startSlotIndex: data.startSlotIndex,
      durationInHours: data.durationInHours,
      eventName: data.eventName,
      eventDate: data.eventDate,
      eventStartTime: data.eventStartTime,
      eventEndTime: data.eventEndTime,
      speakersName: data.speakersName,
      speakersDesignation: data.speakersDesignation,
      awarenessEvent: data.awarenessEvent,
      requirements: data.requirements,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      permissionForSocialMedia: data.permissionForSocialMedia,
      copyrightRestrictions: data.copyrightRestrictions,
      requesterName: data.requesterName,
      requesterDepartment: data.requesterDepartment,
      requesterEmail: data.requesterEmail || userSession.user.email,
      requesterId: userSession.user.id,
      status: "Pending",
      createdAt: new Date(),
    };

    // save booking using the session (so commit/abort affects it)
    const booking = new Booking(bookingDoc);
    await booking.save({ session: mongoSession });

    // If you have other DB writes (e.g., mark slots reserved), ensure they run here
    // and are passed { session: mongoSession } as well.

    await mongoSession.commitTransaction();
    mongoSession.endSession();

    return NextResponse.json(
      { success: true, message: "Booking created successfully", bookingId: booking.id },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Create booking error:", err);
    try {
      await mongoSession.abortTransaction();
    } catch (e) {
      console.error("Abort transaction failed:", e);
    } finally {
      mongoSession.endSession();
    }
    return NextResponse.json({ error: err?.message || "Failed to create booking" }, { status: 500 });
  }
}
