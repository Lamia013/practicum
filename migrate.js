
import dns from "dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();


const databaseUrl = process.env.DATABASE_URL;

const EVENT_ID = "676123456789012345678901";
async function migrate() {
    try {
        await mongoose.connect(process.env.DATABASE_URL);

        console.log("MongoDB connected!");

        const db = mongoose.connection.db;

        // Find existing user, event, and organization
        const user = await db.collection("users").findOne({});
        const event = process.env.EVENT_ID
            ? await db.collection("events").findOne({
                _id: new mongoose.Types.ObjectId(process.env.EVENT_ID)
            })
            : await db.collection("events").findOne({});

        const organization = await db.collection("organizations").findOne({});

        if (!user || !event || !organization) {
            throw new Error(
                "User, event, or organization not found. Add these records first."
            );
        }

        // Check whether seat A1 is already confirmed
        const existingTicket = await db.collection("tickets").findOne({
            event: event._id,
            seat: "A1",
            status: "Confirmed"
        });

        if (existingTicket) {
            console.log("Seat A1 is already sold. No duplicate inserted.");
            return;
        }

        // Insert one mock ticket
        const ticket = {
            user: user._id,
            event: event._id,
            organization: organization._id,
            ticketType: "Regular",
            seat: "A1",
            price: 500,
            qrCode: "MOCK-TICKET-A1-" + Date.now(),
            status: "Confirmed",
            date: new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await db.collection("tickets").insertOne(ticket);

        console.log("Mock ticket inserted successfully!");
        console.log("Event ID:", event._id.toString());
        console.log("Sold seat: A1");

    } catch (error) {
        console.error("Migration failed:", error);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
        console.log("MongoDB connection closed.");
    }
}

migrate();
