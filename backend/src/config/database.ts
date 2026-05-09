import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI!;

  mongoose.set('strictQuery', false);

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('DB connection failed:', err);
    process.exit(1);
  }
}
