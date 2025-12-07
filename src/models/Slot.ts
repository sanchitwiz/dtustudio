// models/Slot.ts
import mongoose, { Schema, model, models, Document } from 'mongoose';

export interface ISlot extends Document {
  date: Date;
  slotTime: string;
  slotIndex: number;
  photographerBooked: boolean;
  videographerBooked: boolean;
  photographerBookedBy?: mongoose.Types.ObjectId;
  videographerBookedBy?: mongoose.Types.ObjectId;
  photographerBookingId?: string; // Links to Booking.id
  videographerBookingId?: string; // Links to Booking.id
  createdAt: Date;
  updatedAt: Date;
}

const SlotSchema = new Schema<ISlot>(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    slotTime: {
      type: String,
      required: [true, 'Slot time is required'],
      enum: [
        '9:30 AM - 10:30 AM',
        '10:30 AM - 11:30 AM',
        '11:30 AM - 12:30 PM',
        '12:30 PM - 1:30 PM',
        '1:30 PM - 2:30 PM',
        '2:30 PM - 3:30 PM',
        '3:30 PM - 4:30 PM',
        '4:30 PM - 5:30 PM',
      ],
    },
    slotIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 7,
    },
    photographerBooked: {
      type: Boolean,
      default: false,
      index: true,
    },
    videographerBooked: {
      type: Boolean,
      default: false,
      index: true,
    },
    photographerBookedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    videographerBookedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    photographerBookingId: {
      type: String,
      required: false,
      index: true,
    },
    videographerBookingId: {
      type: String,
      required: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

SlotSchema.index({ date: 1, slotIndex: 1 }, { unique: true });
SlotSchema.index({ date: 1, photographerBooked: 1, videographerBooked: 1 });

export const Slot = models.Slot || model<ISlot>('Slot', SlotSchema);
