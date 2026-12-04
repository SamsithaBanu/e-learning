
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { clientOrigin, nodeEnv } from "./config/env.js";
import {
    errorHandler,
    notFound
} from "./middlewares/error.middleware.js";
import authRoutes from './modules/auth/auth.routes.js'
import courseRoutes from './modules/courses/course.routes.js'
import enrollmentRoutes from './modules/enrollments/enrollment.routes.js';
import adminTestRoutes from './modules/tests/test.admin.routes.js';
import attemptRoutes from './modules/attempts/attempt.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

app.use(
    cors({
        origin: clientOrigin,
        credentials: true
    })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

if (nodeEnv !== "test") app.use(morgan("dev"));

app.use(
    "/uploads",
    express.static(path.join(__dirname, "..", "uploads"))
);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "E-learning API is running"
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/me', enrollmentRoutes);
app.use('/api/admin/tests', adminTestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', attemptRoutes)

app.use(notFound);
app.use(errorHandler);

export default app;
