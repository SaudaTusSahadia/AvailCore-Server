import { envVars } from "./config/env";
import app from "./app";
import { prisma } from "./lib/prisma";

const PORT = envVars.PORT || 5000;

async function main() {
    try {
        await prisma.$connect();
        console.log("Connected to the database successfully.");

        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
            console.log(`API base URL: http://localhost:${PORT}/api/v1`);
        });
    } catch (error) {
        console.error("An error occurred:", error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

main();
