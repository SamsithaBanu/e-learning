import app from "./app.js";
import connectDB from "./config/db.js";
import { port } from "./config/env.js";

async function start() {
    try {
        await connectDB()
        app.listen(port, () => console.log('server is running'));
    } catch (err) {
        console.error('Failed to start server: ', err.message);
        process.exit(1);
    }
}

start();