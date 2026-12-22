
import dns from "dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

async function migrateTickets() {
    try {
        await mongoose.connect(process.env.DATABASE_URL);

        console.log("MongoDB connected!");

        const tickets = mongoose.connection.collection("tickets");

        const result = await tickets.updateMany(
            {},
            [
                {
                    $set: {
                        ticketType: {
                            $ifNull: ["$ticketType", "Regular"]
                        },
                        price: {
                            $ifNull: ["$price", 0]
                        },
                        qrCode: {
                            $ifNull: ["$qrCode", ""]
                        },
                        status: {
                            $ifNull: ["$status", "Pending"]
                        },
                        date: {
                            $ifNull: ["$date", "$$NOW"]
                        }
                    }
                }
            ]
        );

        console.log("Migration completed!");
        console.log("Matched:", result.matchedCount);
        console.log("Modified:", result.modifiedCount);

    } catch (error) {
        console.error("Migration failed:", error);
    } finally {
        await mongoose.disconnect();
    }
}

migrateTickets();
