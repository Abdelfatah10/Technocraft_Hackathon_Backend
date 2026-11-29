import { errorHandler } from "../middleware/error.middleware.js";
import { GlobalLimiter } from '../middleware/limiter.middleware.js';

import authRoutes from "./auth/auth.routes.js";
import audioRoutes from "./audio/audio.routes.js";
import jobsRoutes from "./jobs/jobs.routes.js";
import usersRoutes from "./users/users.routes.js";
import logsRoutes from "./logs/logs.routes.js";
import dashboardRoutes from "./dashboard/dashboard.routes.js";


const setupRoutes = (app) => {
    // app.use(GlobalLimiter);

    // API Routes
    app.use('/api/v1/auth', authRoutes);
    app.use('/api/v1/audios', audioRoutes);
    app.use('/api/v1/jobs', jobsRoutes);
    app.use('/api/v1/users', usersRoutes);
    app.use('/api/v1/logs', logsRoutes);
    app.use('/api/v1/dashboard', dashboardRoutes);
    

    // Health Check
    app.get('/api/v1/health', (req, res) => {
        res.status(200).json({
            success: true,
            data: { timestamp: new Date().toISOString() },
            code: 'HEALTH_CHECK',
            message: 'API is running smoothly.',
        });
    });

    // 404 handler for undefined routes
    app.use((req, res) => {
        res.status(404).json({
            success: false,
            data: null,
            code: 'ROUTE_NOT_FOUND',
            message: 'Route not found',
            errors: [{ field: 'route', code: `Cannot ${req.method} ${req.originalUrl}` }],
        });
    });

    // Error handling middleware
    app.use(errorHandler);
};

export default setupRoutes;