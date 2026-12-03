import dns from 'node:dns';
import mongoose from 'mongoose';

// Some networks/routers can't resolve MongoDB Atlas "mongodb+srv" addresses.
// Using public DNS servers fixes `querySrv ECONNREFUSED` errors.
dns.setServers(['1.1.1.1', '8.8.8.8']);

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
