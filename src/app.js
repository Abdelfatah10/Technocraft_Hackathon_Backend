import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';


// Import routes
import setupRoutes from './modules/index.js';

import { ENV } from './config/env.js';
import { Errors } from './errors/errors.js';
import prisma from './config/prisma.js';


let isShuttingDown = false;

const handleFatalError = async (error) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.error('Fatal error:', error);

    try {
        await prisma.$disconnect();
    } catch (disconnectError) {
        console.error(
            'Error disconnecting from the database:',
            disconnectError
        );
    }

    process.exit(1);
};

process.on('uncaughtException', handleFatalError);

process.on('unhandledRejection', handleFatalError);


const allowedOrigins = [
    ENV.FRONTEND_URL,
];


const app = express();

// Disable x-powered-by header
app.disable('x-powered-by');

// Set security headers with Helmet
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
        contentSecurityPolicy: false
    })
);

// Enable compression for all responses
app.use(compression());


// Enable CORS
app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.warn(`CORS policy: Origin ${origin} not allowed`);
        return callback(Errors.CORS_ERROR, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());



// Setup routes
setupRoutes(app);



export default app;