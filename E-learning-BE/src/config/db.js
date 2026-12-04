import mongoose from 'mongoose';
import { mongoUri } from './env.js';

async function connectDB() {
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');
}

export default connectDB;