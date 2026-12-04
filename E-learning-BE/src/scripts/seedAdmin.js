// Usage: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=secret123 [ADMIN_NAME="Admin"] npm run seed:admin
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../modules/auth/user.model.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Admin' } = process.env;

async function run() {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables');
        process.exit(1);
    }
    if (ADMIN_PASSWORD.length < 8) {
        console.error('ADMIN_PASSWORD must be at least 8 characters');
        process.exit(1);
    }

    await connectDB();
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
        existing.role = 'admin';
        await existing.save();
        console.log(`Existing user ${email} promoted to admin`);
    } else {
        await User.create({ name: ADMIN_NAME, email, password: ADMIN_PASSWORD, role: 'admin' });
        console.log(`Admin user ${email} created`);
    }
    await mongoose.disconnect();
}

run().catch(async (err) => {
    console.error('Seeding failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
});
