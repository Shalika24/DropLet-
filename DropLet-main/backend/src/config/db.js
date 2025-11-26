import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('Missing MONGODB_URI. Set it in your environment variables.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
