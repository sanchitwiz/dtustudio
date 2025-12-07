// seed/seed.ts
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { getUserModel } from '@/models/User';

// In the authorize function:
const User = getUserModel();

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  throw new Error('Please define MONGODB_URI in .env.local');
}

// Sample users to seed
const users = [
  {
    email: 'sanchit@gmail.com',
    password: 'Default@123',
    role: 'admin',
    mustChangePassword: true,
  },
  {
    email: 'faculty2@gmail.com',
    password: 'Default@123',
    role: 'faculty',
    mustChangePassword: true,
  }
];

async function seedDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing users (optional - comment out if you don't want to clear)
    console.log('🗑️  Clearing existing users...');
    await User.deleteMany({});
    console.log('✅ Existing users cleared');

    // Hash passwords and prepare users
    console.log('🔐 Hashing passwords...');
    const hashedUsers = await Promise.all(
      users.map(async (user) => ({
        ...user,
        password: await bcrypt.hash(user.password, 10),
      }))
    );

    // Insert users
    console.log('📝 Inserting users...');
    const insertedUsers = await User.insertMany(hashedUsers);
    console.log(`✅ Successfully seeded ${insertedUsers.length} users`);

    // Display seeded users
    console.log('\n📋 Seeded Users:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. Email: ${user.email} | Role: ${user.role} | Password: ${user.password}`);
    });

    console.log('\n✨ Database seeding completed successfully!');
    console.log('⚠️  Remember: All users must change their password on first login');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the seed function
seedDatabase();
