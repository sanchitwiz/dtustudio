// app/booking/edit/[id]/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { use } from "react";
import { useSession } from "next-auth/react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import axios from "axios";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Calendar, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";

// Zod schema
const BookingSchema = z.object({
  eventName: z.string().min(1, "Event name is required"),
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(),
  awarenessEvent: z.string().optional(),
  requirements: z.object({
    photography: z.boolean().default(false),
    videography: z.boolean().default(false),
    editingHighlights: z.boolean().default(false),
    editingFull: z.boolean().default(false),
  }),
  contactEmail: z.string().email("Invalid email"),
  contactPhone: z.string().min(10, "Invalid phone number"),
  permissionForSocialMedia: z.boolean().default(false),
  copyrightRestrictions: z.string().optional(),
  requesterName: z.string().min(1, "Requester name required"),
  requesterDepartment: z.string().min(1, "Department required"),
});

type BookingFormData = z.infer<typeof BookingSchema>;

export default function EditBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);
  const { data: session } = useSession();

  const [booking, setBooking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, formState, reset } = useForm<BookingFormData>({
    resolver: zodResolver(BookingSchema),
  });

  // Fetch booking data
  useEffect(() => {
    const fetchBooking = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get(`/api/bookings/${id}`);
        const bookingData = response.data.booking;
        
        setBooking(bookingData);

        // Pre-fill form with existing data
        reset({
          eventName: bookingData.eventName || "",
          speakersName: bookingData.speakersName || "",
          speakersDesignation: bookingData.speakersDesignation || "",
          awarenessEvent: bookingData.awarenessEvent || "",
          requirements: {
            photography: bookingData.requirements?.photography || false,
            videography: bookingData.requirements?.videography || false,
            editingHighlights: bookingData.requirements?.editingHighlights || false,
            editingFull: bookingData.requirements?.editingFull || false,
          },
          contactEmail: bookingData.contactEmail || "",
          contactPhone: bookingData.contactPhone || "",
          permissionForSocialMedia: bookingData.permissionForSocialMedia || false,
          copyrightRestrictions: bookingData.copyrightRestrictions || "",
          requesterName: bookingData.requesterName || "",
          requesterDepartment: bookingData.requesterDepartment || "",
        });
      } catch (error: any) {
        toast.error("Failed to fetch booking");
        router.push("/dashboard");
      } finally {
        setIsLoading(false);
      }
    };

    fetchBooking();
  }, [id, reset, router]);

  // Check if user can edit
  useEffect(() => {
    if (booking && session?.user?.email) {
      const canEdit =
        session.user.role === "admin" ||
        booking.requesterEmail === session.user.email;

      if (!canEdit) {
        toast.error("You don't have permission to edit this booking");
        router.push("/dashboard");
      }

      if (booking.status !== "Pending") {
        toast.error("Can only edit pending bookings");
        router.push(`/booking/pdf-preview/${id}`);
      }
    }
  }, [booking, session, router, id]);

  const onSubmit: SubmitHandler<BookingFormData> = async (data) => {
    setError(null);
    setSubmitting(true);

    try {
      const response = await axios.put(`/api/bookings/${id}`, data);

      if (!response.data?.success) {
        throw new Error(response.data?.error || "Failed to update booking");
      }

      toast.success("Booking updated successfully!");
      router.push(`/booking/pdf-preview/${id}`);
    } catch (err: any) {
      console.error("Update error:", err);
      const message = err.response?.data?.error || err.message || "Failed to update booking";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Booking not found</p>
      </div>
    );
  }

  const eventDateFormatted = booking.eventDate ? booking.eventDate.split('T')[0] : "";

  return (
    <div className="container mx-auto py-8 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.push(`/booking/pdf-preview/${id}`)}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Preview
        </Button>

        {/* Alert */}
        <Card className="border-yellow-500 bg-yellow-50">
          <CardContent className="flex items-center gap-3 pt-6">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <p className="text-sm text-yellow-800">
              You are editing booking <strong>{booking.id}</strong>. Changes will update the existing booking.
            </p>
          </CardContent>
        </Card>

        {/* Booking Summary (Read-only) */}
        <Card>
          <CardHeader>
            <CardTitle>Booking Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Date:</span>
              <span>{eventDateFormatted ? format(new Date(eventDateFormatted), "EEEE, MMMM d, yyyy") : "N/A"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Time:</span>
              <span>{booking.eventStartTime} - {booking.eventEndTime}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Duration:</span>
              <span>{booking.durationInHours} hour(s)</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Badge variant="secondary">{booking.status}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle>Edit Booking Details</CardTitle>
            <CardDescription>Update the information below</CardDescription>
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

              {/* Event Date and Time - Read Only */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Event Date *</Label>
                  <Input
                    type="date"
                    value={eventDateFormatted}
                    readOnly
                    className="bg-muted/50 cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Cannot be changed</p>
                </div>

                <div>
                  <Label>Start Time *</Label>
                  <Input
                    type="time"
                    value={booking.eventStartTime || ""}
                    readOnly
                    className="bg-muted/50 cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Cannot be changed</p>
                </div>

                <div>
                  <Label>End Time *</Label>
                  <Input
                    type="time"
                    value={booking.eventEndTime || ""}
                    readOnly
                    className="bg-muted/50 cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Cannot be changed</p>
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
                <Input {...register("speakersDesignation")} placeholder="Designation(s)" />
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
                    onClick={() => router.push(`/booking/pdf-preview/${id}`)}
                    disabled={submitting}
                    type="button"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Booking"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
