// models/User.ts
import mongoose, { Schema } from 'mongoose';

export interface IUser {
  email: string;
  password: string;
  role: 'admin' | 'faculty';
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
    role: {
      type: String,
      enum: ['admin', 'faculty'],
      default: 'faculty',
    },
    mustChangePassword: {
      type: Boolean,
      default: true,
    },
  },
  { 
    timestamps: true 
  }
);

// Use getter function
export const getUserModel = () => {
  return mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
};

export default getUserModel;
