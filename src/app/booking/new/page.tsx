// app/booking/new/page.tsx
"use client"

import React, { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { useForm, SubmitHandler, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, ArrowLeft, Calendar, Clock } from "lucide-react"
import { TIME_SLOTS } from "@/lib/slots-utils"
import axios from "axios"

// Zod schema
const BookingSchema = z.object({
  // id is generated server-side
  // bookingDate, startSlotIndex, durationInHours are from URL params

  // Core fields
  eventName: z.string().min(1, "Event name is required"),
  // eventStartTime and eventEndTime are derived from slot and duration

  // Speakers
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(), 
  awarenessEvent: z.string().optional(),

  // Requirements
  requirements: z.object({
    photography: z.boolean().default(false),
    videography: z.boolean().default(false),
    editingHighlights: z.boolean().default(false),
    editingFull: z.boolean().default(false),
  }),

  // Contact
  contactEmail: z.string().email("Invalid email"),
  contactPhone: z.string().min(10, "Invalid phone number"),

  // Permissions
  permissionForSocialMedia: z.boolean().default(false),
  copyrightRestrictions: z.string().optional(),

  // Requester
  requesterName: z.string().min(1, "Requester name required"),
  requesterDepartment: z.string().min(1, "Department required"),
  // requesterId is from session
})

type BookingFormData = z.infer<typeof BookingSchema>

export default function BookingFormPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session } = useSession()

  // TODO: this is not booking data, this is event date
  const urlDate = searchParams.get("date") ?? ""
  const eventDate = urlDate.toString().split('T')[0]

  // here we can get the time of starting of slot booking slot index
  const slotIndexForStartTime = searchParams.get("slotIndex") ?? ""
  const eventStartTime = TIME_SLOTS[parseInt(slotIndexForStartTime)].start ?? ""
  
  // This is meant to be prefiled as slot time + duration
  const duration = searchParams.get("duration") ?? "1"

  function addHours(timeString: string, hoursToAdd: number) {
    const [hours, minutes] = timeString.split(":").map(Number);
    const date = new Date();
    date.setHours(hours);
    date.setMinutes(minutes);
    date.setSeconds(0);
  
    date.setHours(date.getHours() + hoursToAdd);
  
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
  
    return `${hh}:${mm}`;
  }
  
  const eventEndTime = addHours(eventStartTime, parseInt(duration));

  const photography = searchParams.get("photography") === "true"
  const videography = searchParams.get("videography") === "true"

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { register, handleSubmit, setValue, watch, formState, control, reset } = useForm<BookingFormData>({
    resolver: zodResolver(BookingSchema),
    defaultValues: {
      eventName: "",

      speakersName: "",
      speakersDesignation: "",

      awarenessEvent: "",

      requirements: {
        photography: photography,
        videography: videography,
        editingHighlights: false,
        editingFull: false,
      },
      contactEmail: "",
      contactPhone: "",

      copyrightRestrictions: "",
      permissionForSocialMedia: false,

      requesterName: "",
      requesterDepartment: "",
    },
  })

  // Pre-fill user info
  function capitalize(name: string) {
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  useEffect(() => {
    if (session?.user?.email) {
      setValue("requesterName", capitalize(session.user.email.split("@")[0]))
      setValue("contactEmail", session.user.email)
    }
  }, [session, setValue])



  // Validate required params
  useEffect(() => {
    if (!eventDate || !slotIndexForStartTime || !duration || (!photography && !videography)) {
      toast.error("Invalid booking parameters")
      router.push("/dashboard")
    }
  }, [eventDate, slotIndexForStartTime, duration, photography, videography, router])



  const onSubmit: SubmitHandler<BookingFormData> = async (data) => {
    setError(null);
    setSubmitting(true);
  
    const parsedSlotIndex = Number.isFinite(Number(slotIndexForStartTime))
      ? parseInt(slotIndexForStartTime as string, 10)
      : NaN;
    const parsedDuration = Number.isFinite(Number(duration))
      ? parseInt(duration as string, 10)
      : NaN;
  
    if (Number.isNaN(parsedSlotIndex)) {
      setError("Invalid slot index");
      toast.error("Invalid slot index");
      setSubmitting(false);
      return;
    }
  
    if (Number.isNaN(parsedDuration) || parsedDuration <= 0) {
      setError("Invalid duration");
      toast.error("Invalid duration");
      setSubmitting(false);
      return;
    }
  
    // Prepare payload (use deterministic Date if needed)
    const bookingPayload = {
      ...data,
      requesterEmail: session?.user?.email || data.contactEmail,
      eventDate: new Date(eventDate).toISOString(),
      eventStartTime: eventStartTime,
      eventEndTime: eventEndTime,
      startSlotIndex: parsedSlotIndex,
      durationInHours: parsedDuration,
    };
  
    console.log("Submitting booking:", bookingPayload);
  
    let bookingId: string | undefined;
  
    try {
      // Create booking
      console.log("📌 FINAL JSON SENT TO BACKEND:", bookingPayload);
      const { data: body } = await axios.post("/api/bookings/create", bookingPayload);

      console.log("Booking creation response, where you are not getting booking id:", body);
      
      if (!body?.success) {
        // If API responds 200 but with success: false
        const msg = body?.error || "Failed to create booking";
        throw new Error(msg);
      }
  
      bookingId = body.bookingId;
      if (!bookingId) {
        throw new Error("Booking created but no booking id returned");
      }
  
      toast.success("Booking created successfully!");
  
      // Try to request server-side PDF generation (best-effort)
      try {
        await axios.post("/api/pdf/generate", { bookingId });
        // No need to await a response body if server does generation async,
        // but axios will wait for the request to complete successfully.
      } catch (pdfErr: any) {
        // PDF generation is non-critical: warn but continue
        console.warn("PDF generation will happen on preview page:", pdfErr);
      }
  
      router.push(`/booking/pdf-preview/${bookingId}`);
    } catch (err: any) {
      console.error("Booking error:", err);
      const message =
        err.response?.data?.error || err.message || "Failed to create booking";
  
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };
  

  const selectedDate = eventDate ? new Date(eventDate) : null
  const selectedSlot = slotIndexForStartTime ? TIME_SLOTS[parseInt(slotIndexForStartTime)] : null
  
  return (
    <div className="container mx-auto py-8 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.push("/dashboard")}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        {/* Booking Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Booking Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Date:</span>
              <span>
                {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "N/A"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Time Slot:</span>
              <span>{selectedSlot?.time || "N/A"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Duration:</span>
              <span>{duration} hour(s)</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Services:</span>
              <span>
                {photography && "Photography"}
                {photography && videography && " + "}
                {videography && "Videography"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Service Request Form</CardTitle>
            <CardDescription>
              Fill in the details for your booking
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Event Details */}
              <div>
                <Label>1. Name of the Event *</Label>
                <Input {...register("eventName")} placeholder="Event name" />
                {formState.errors.eventName && (
                  <p className="text-sm text-destructive mt-1">
                    {formState.errors.eventName.message}
                  </p>
                )}
              </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>4. Event Date *</Label>
                <Input
                  type="text"
                  value={eventDate}
                  readOnly
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>

              <div>
                <Label>Event Start Time *</Label>
                <Input
                  type="time"
                  value={eventStartTime}
                  readOnly
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>

              <div>
                <Label>Event End Time *</Label>
                <Input
                  type="time"
                  value={eventEndTime}
                  readOnly
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>
            </div>
              <div>
                <Label>5. If it is an Awareness Day Event, please mention</Label>
                <Input
                  {...register("awarenessEvent")}
                  placeholder="e.g., World Environment Day"
                />
              </div>

              {/* Speakers */}
              <div>
                <Label>6. Name(s) of the speakers</Label>
                <Input
                  {...register("speakersName")}
                  placeholder="Speaker names (comma separated)"
                />
              </div>

              <div>
                <Label>7. Designation of the speaker(s)</Label>
                <Input
                  {...register("speakersDesignation")}
                  placeholder="Designation(s)"
                />
              </div>

              {/* Requirements */}
              <div>
                <Label>8. Additional Requirements</Label>
                <div className="flex flex-col gap-2 mt-2">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" {...register("requirements.editingHighlights")} />
                    <span>Video Editing - Highlights (Short clips)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" {...register("requirements.editingFull")} />
                    <span>Video Editing - Full Event Coverage</span>
                  </label>
                </div>
              </div>

              {/* Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>9. Email ID *</Label>
                  <Input {...register("contactEmail")} placeholder="email@example.com" />
                  {formState.errors.contactEmail && (
                    <p className="text-sm text-destructive mt-1">
                      {formState.errors.contactEmail.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label>Phone Number *</Label>
                  <Input {...register("contactPhone")} placeholder="+91-XXXXXXXXXX" />
                  {formState.errors.contactPhone && (
                    <p className="text-sm text-destructive mt-1">
                      {formState.errors.contactPhone.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Permissions */}
              <div>
                <Label>10. Permissions</Label>
                <div className="flex flex-col gap-2 mt-2">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" {...register("permissionForSocialMedia")} />
                    <span>Permission for social media usage</span>
                  </label>
                </div>
              </div>

              <div>
                <Label>11. Any copyright restrictions</Label>
                <Textarea
                  {...register("copyrightRestrictions")}
                  placeholder="Describe any restrictions"
                  rows={3}
                />
              </div>

              {/* Requester */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>12. Name of requester *</Label>
                  <Input {...register("requesterName")} placeholder="Your name" />
                  {formState.errors.requesterName && (
                    <p className="text-sm text-destructive mt-1">
                      {formState.errors.requesterName.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label>Department *</Label>
                  <Input
                    {...register("requesterDepartment")}
                    placeholder="Department / Branch"
                  />
                  {formState.errors.requesterDepartment && (
                    <p className="text-sm text-destructive mt-1">
                      {formState.errors.requesterDepartment.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Submit */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  {error && <Badge variant="destructive">{error}</Badge>}
                  {Object.keys(formState.errors).length > 0 && (
                    <p className="text-sm text-destructive">Please fix the errors above</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => router.push("/dashboard")}
                    disabled={submitting}
                    type="button"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Booking"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
