// models/Booking.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IBooking extends Document {
  id: string;
  
  // Slot booking info
  bookingDate: Date;
  startSlotIndex: number;
  durationInHours: number;
  
  // Core fields
  eventName: string;
  eventDate: string;
  eventTime: string;

  // Speakers
  speakersName?: string;
  speakersDesignation?: string;

  // Awareness day
  awarenessEvent?: string;

  // Requirements
  requirements: {
    photography: boolean;
    videography: boolean;
    editingHighlights: boolean;
    editingFull: boolean;
  };

  // Contact
  contactEmail: string;
  contactPhone: string;

  // Permissions
  permissionForSocialMedia: boolean;
  copyrightRestrictions?: string;

  // Requester
  requesterName: string;
  requesterDepartment: string;
  requesterId: mongoose.Types.ObjectId;

  // HOD / admin fields
  hodApproved: boolean;
  photographerAssigned: string;
  videographerAssigned: string;
  editorAssigned: string;

  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  adminReason?: string;

  // PDF
  pdfUrl?: string;

  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    id: { 
      type: String, 
      required: true, 
      unique: true,
      index: true,
    },
    
    bookingDate: { 
      type: Date, 
      required: true,
      index: true,
    },
    startSlotIndex: { 
      type: Number, 
      required: true,
      min: 0,
      max: 7,
    },
    durationInHours: { 
      type: Number, 
      required: true,
      min: 1,
      max: 8,
    },

    eventName: { type: String, required: true },
    eventDate: { type: String, required: true },
    eventTime: { type: String, required: true },

    speakersName: { type: String, required: false },
    speakersDesignation: { type: String, required: false },

    awarenessEvent: { type: String, required: false },

    requirements: {
      photography: { type: Boolean, default: false },
      videography: { type: Boolean, default: false },
      editingHighlights: { type: Boolean, default: false },
      editingFull: { type: Boolean, default: false },
    },

    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },

    permissionForSocialMedia: { type: Boolean, required: true },
    copyrightRestrictions: { type: String, required: false },

    requesterName: { type: String, required: true },
    requesterDepartment: { type: String, required: true },
    requesterId: { 
      type: Schema.Types.ObjectId, 
      ref: 'User',
      required: true,
      index: true,
    },

    hodApproved: { type: Boolean, default: false },
    photographerAssigned: { type: String, default: '' },
    videographerAssigned: { type: String, default: '' },
    editorAssigned: { type: String, default: '' },

    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending',
      index: true,
    },

    adminReason: { type: String, default: '' },
    pdfUrl: { type: String, required: false },
  },
  { timestamps: true }
);

// Compound indices for queries
BookingSchema.index({ bookingDate: 1, startSlotIndex: 1 });
BookingSchema.index({ requesterId: 1, status: 1 });

// Use getter function to avoid initialization issues
export const getBookingModel = () => {
  return mongoose.models.Booking || mongoose.model<IBooking>('Booking', BookingSchema);
};

// For convenience, export default
export default getBookingModel;
