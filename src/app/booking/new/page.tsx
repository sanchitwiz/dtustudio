// app/booking/new/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, Clock, Loader2, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { TIME_SLOTS } from '@/lib/slots-utils';

const bookingFormSchema = z.object({
  eventName: z.string().min(1, 'Event name is required'),
  eventDate: z.string().min(1, 'Event date is required'),
  eventTime: z.string().min(1, 'Event time is required'),
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(),
  awarenessEvent: z.string().optional(),
  contactEmail: z.string().email('Invalid email address'),
  contactPhone: z.string().min(10, 'Phone number must be at least 10 digits'),
  permissionForSocialMedia: z.boolean(),
  copyrightRestrictions: z.string().optional(),
  requesterName: z.string().min(1, 'Your name is required'),
  requesterDepartment: z.string().min(1, 'Department is required'),
  editingHighlights: z.boolean(),
  editingFull: z.boolean(),
});

type BookingFormData = z.infer<typeof bookingFormSchema>;

export default function BookingFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get query params
  const date = searchParams.get('date');
  const slotIndex = searchParams.get('slotIndex');
  const duration = searchParams.get('duration');
  const photography = searchParams.get('photography') === 'true';
  const videography = searchParams.get('videography') === 'true';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      permissionForSocialMedia: false,
      editingHighlights: false,
      editingFull: false,
    },
  });

  const permissionForSocialMedia = watch('permissionForSocialMedia');
  const editingHighlights = watch('editingHighlights');
  const editingFull = watch('editingFull');

  // Pre-fill user info
  useEffect(() => {
    if (session?.user?.email) {
      setValue('requesterName', session.user.email.split('@')[0]);
      setValue('contactEmail', session.user.email);
    }
  }, [session, setValue]);

  // Validate required params
  useEffect(() => {
    if (!date || !slotIndex || !duration || (!photography && !videography)) {
      toast.error('Invalid booking parameters');
      router.push('/dashboard');
    }
  }, [date, slotIndex, duration, photography, videography, router]);

  const onSubmit = async (data: BookingFormData) => {
    setIsSubmitting(true);

    try {
      const response = await axios.post('/api/bookings/create', {
        bookingDate: date,
        startSlotIndex: parseInt(slotIndex || '0'),
        durationInHours: parseInt(duration || '1'),
        requirements: {
          photography,
          videography,
          editingHighlights: data.editingHighlights,
          editingFull: data.editingFull,
        },
        eventName: data.eventName,
        eventDate: data.eventDate,
        eventTime: data.eventTime,
        speakersName: data.speakersName,
        speakersDesignation: data.speakersDesignation,
        awarenessEvent: data.awarenessEvent,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        permissionForSocialMedia: data.permissionForSocialMedia,
        copyrightRestrictions: data.copyrightRestrictions,
        requesterName: data.requesterName,
        requesterDepartment: data.requesterDepartment,
      });

      toast.success('Booking created successfully!');
      router.push(`/preview/${response.data.bookingId}`);
    } catch (error: any) {
      toast.error('Failed to create booking', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedDate = date ? new Date(date) : null;
  const selectedSlot = slotIndex ? TIME_SLOTS[parseInt(slotIndex)] : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/dashboard')}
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
              {selectedDate
                ? format(selectedDate, 'EEEE, MMMM d, yyyy')
                : 'N/A'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">Time Slot:</span>
            <span>{selectedSlot?.time || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">Duration:</span>
            <span>{duration} hour(s)</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Services:</span>
            <span>
              {photography && 'Photography'}
              {photography && videography && ' + '}
              {videography && 'Videography'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Booking Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Event Details */}
        <Card>
          <CardHeader>
            <CardTitle>Event Details</CardTitle>
            <CardDescription>
              Provide information about your event
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="eventName">
                Event Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="eventName"
                {...register('eventName')}
                placeholder="e.g., Annual Tech Conference 2025"
              />
              {errors.eventName && (
                <p className="text-sm text-red-600">{errors.eventName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="eventDate">
                  Event Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="eventDate"
                  type="date"
                  {...register('eventDate')}
                />
                {errors.eventDate && (
                  <p className="text-sm text-red-600">{errors.eventDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventTime">
                  Event Time <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="eventTime"
                  type="time"
                  {...register('eventTime')}
                />
                {errors.eventTime && (
                  <p className="text-sm text-red-600">{errors.eventTime.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="awarenessEvent">
                Awareness Event (if applicable)
              </Label>
              <Input
                id="awarenessEvent"
                {...register('awarenessEvent')}
                placeholder="e.g., World Environment Day"
              />
            </div>
          </CardContent>
        </Card>

        {/* Speakers Information */}
        <Card>
          <CardHeader>
            <CardTitle>Speakers Information</CardTitle>
            <CardDescription>Optional - If your event has speakers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="speakersName">Speaker Name(s)</Label>
              <Input
                id="speakersName"
                {...register('speakersName')}
                placeholder="e.g., Dr. John Doe, Prof. Jane Smith"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="speakersDesignation">Speaker Designation(s)</Label>
              <Input
                id="speakersDesignation"
                {...register('speakersDesignation')}
                placeholder="e.g., CEO of TechCorp, Professor at MIT"
              />
            </div>
          </CardContent>
        </Card>

        {/* Service Requirements */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Requirements</CardTitle>
            <CardDescription>
              Select any additional services you need
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="editingHighlights"
                  checked={editingHighlights}
                  onCheckedChange={(checked) =>
                    setValue('editingHighlights', checked as boolean)
                  }
                />
                <Label
                  htmlFor="editingHighlights"
                  className="text-sm font-normal cursor-pointer"
                >
                  Video Editing - Highlights (Short clips)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="editingFull"
                  checked={editingFull}
                  onCheckedChange={(checked) =>
                    setValue('editingFull', checked as boolean)
                  }
                />
                <Label
                  htmlFor="editingFull"
                  className="text-sm font-normal cursor-pointer"
                >
                  Video Editing - Full Event Coverage
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>
              How can we reach you for this booking?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contactEmail">
                Contact Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="contactEmail"
                type="email"
                {...register('contactEmail')}
                placeholder="your.email@example.com"
              />
              {errors.contactEmail && (
                <p className="text-sm text-red-600">
                  {errors.contactEmail.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactPhone">
                Contact Phone <span className="text-red-500">*</span>
              </Label>
              <Input
                id="contactPhone"
                {...register('contactPhone')}
                placeholder="+91 9876543210"
              />
              {errors.contactPhone && (
                <p className="text-sm text-red-600">
                  {errors.contactPhone.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Permissions */}
        <Card>
          <CardHeader>
            <CardTitle>Permissions & Rights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start space-x-2">
              <Checkbox
                id="permissionForSocialMedia"
                checked={permissionForSocialMedia}
                onCheckedChange={(checked) =>
                  setValue('permissionForSocialMedia', checked as boolean)
                }
              />
              <div className="grid gap-1.5 leading-none">
                <Label
                  htmlFor="permissionForSocialMedia"
                  className="text-sm font-medium cursor-pointer"
                >
                  Permission for Social Media Usage{' '}
                  <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-muted-foreground">
                  I give permission to use photos/videos on social media platforms
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="copyrightRestrictions">
                Copyright Restrictions (if any)
              </Label>
              <Textarea
                id="copyrightRestrictions"
                {...register('copyrightRestrictions')}
                placeholder="Mention any specific restrictions..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Requester Information */}
        <Card>
          <CardHeader>
            <CardTitle>Requester Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="requesterName">
                Your Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="requesterName"
                {...register('requesterName')}
                placeholder="Your full name"
              />
              {errors.requesterName && (
                <p className="text-sm text-red-600">
                  {errors.requesterName.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="requesterDepartment">
                Department <span className="text-red-500">*</span>
              </Label>
              <Input
                id="requesterDepartment"
                {...register('requesterDepartment')}
                placeholder="e.g., Computer Science, Marketing"
              />
              {errors.requesterDepartment && (
                <p className="text-sm text-red-600">
                  {errors.requesterDepartment.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard')}
            className="flex-1"
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Booking'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
