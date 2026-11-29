import app from "./app.js";
import { ENV } from "./config/env.js";
import { connectToDatabase } from "./config/prisma.js";
import { seedDatabase } from "./services/seed.js";
import { startJobWorker } from "./jobs/job-worker.service.js";


const PORT = ENV.PORT || 3000;

app.listen(PORT, async () => {
    console.log(`Server is running on port ${PORT}`);
    try {
        await connectToDatabase();
        await seedDatabase();
        startJobWorker();
    } catch (error) {
        console.error('Error connecting to the database:', error);
    }
});