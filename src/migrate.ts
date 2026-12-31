
import mongoose from "mongoose";
import dotenv from "dotenv";
import { randomUUID } from "crypto";
import dns from "node:dns";

import User from "./models/User.js";
import Event from "./models/Event.js";
import Organization from "./models/Organization.js";
import Admin from "./models/Admin.js";

import Ticket, {
    type TicketTypeName
} from "./models/Ticket.js";

dotenv.config();

dns.setServers(["1.1.1.1", "1.0.0.1"]);

const TICKET_TYPES: TicketTypeName[] = [
    "Early Bird",
    "Regular",
    "Premium"
];

const ROWS = ["A", "B", "C", "D", "E", "F", "G"];
const SEATS_PER_ROW = 8;

// ==========================================
// SHUFFLE ARRAY
// ==========================================

const shuffleArray = <T,>(items: T[]): T[] => {
    const shuffled = [...items];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [
            shuffled[j],
            shuffled[i]
        ];
    }

    return shuffled;
};

// ==========================================
// GENERATE UNIQUE SEAT
// ==========================================

const generateSeat = (
    usedSeats: Set<string>
): string | undefined => {

    const availableSeats: string[] = [];

    for (const row of ROWS) {
        for (let number = 1; number <= SEATS_PER_ROW; number++) {
            const seat = `${row}${number}`;

            if (!usedSeats.has(seat)) {
                availableSeats.push(seat);
            }
        }
    }

    if (availableSeats.length === 0) {
        return undefined;
    }

    const seat = availableSeats[
        Math.floor(Math.random() * availableSeats.length)
    ];

    usedSeats.add(seat);

    return seat;
};

// ==========================================
// MAIN FUNCTION
// ==========================================

const seedOneTicketPerDramaEvent = async () => {

    try {

        if (!process.env.DATABASE_URL) {
            throw new Error("DATABASE_URL is missing.");
        }

        await mongoose.connect(process.env.DATABASE_URL);

        console.log("Connected to MongoDB.");

        // ==========================================
        // 1. GET ALL DRAMA EVENTS
        // ==========================================

        const dramaEvents = await Event.find({
            category: "Drama"
        });

        if (dramaEvents.length === 0) {
            throw new Error("No Drama events found.");
        }

        console.log(
            `Found ${dramaEvents.length} Drama events.`
        );

        // ==========================================
        // 2. EXCLUDE ORGANIZATION AND ADMIN ACCOUNTS
        // ==========================================

        const [organizations, admins] = await Promise.all([
            Organization.find().select("_id"),
            Admin.find().select("_id")
        ]);

        const excludedIds = new Set([
            ...organizations.map(org => String(org._id)),
            ...admins.map(admin => String(admin._id))
        ]);

        // ==========================================
        // 3. GET REGULAR USERS
        // ==========================================

        const allUsers = await User.find();

        const regularUsers = allUsers.filter(
            user => !excludedIds.has(String(user._id))
        );

        if (regularUsers.length === 0) {
            throw new Error("No regular users found.");
        }

        console.log(
            `Eligible regular users: ${regularUsers.length}`
        );

        // ==========================================
        // 4. GENERATE ONE TICKET PER EVENT
        // ==========================================

        const sampleTickets = [];

        const results: {
            event: string;
            user: string;
            seat: string;
            ticketType: string;
            price: number;
        }[] = [];

        const skippedEvents: string[] = [];

        for (const event of dramaEvents) {

            // Get existing tickets for this event.

            const existingTickets = await Ticket.find({
                event: event._id
            }).select("user seat ticketType status");

            // Select users who do not already have
            // a ticket for this particular event.

            const existingUserIds = new Set(
                existingTickets.map(ticket => String(ticket.user))
            );

            const eligibleUsers = regularUsers.filter(
                user => !existingUserIds.has(String(user._id))
            );

            if (eligibleUsers.length === 0) {
                console.log(
                    `Skipped ${event.title}: No eligible users.`
                );

                skippedEvents.push(event.title);
                continue;
            }

            // Check available seats.

            const usedSeats = new Set(
                existingTickets
                    .filter(ticket => ticket.status === "Confirmed")
                    .map(ticket => ticket.seat)
                    .filter(
                        (seat): seat is string => Boolean(seat)
                    )
            );

            if (
                usedSeats.size >=
                Math.min(event.totalSeats, ROWS.length * SEATS_PER_ROW)
            ) {
                console.log(
                    `Skipped ${event.title}: No available seats.`
                );

                skippedEvents.push(event.title);
                continue;
            }

            // Find ticket types with remaining inventory.

            const confirmedTickets = existingTickets.filter(
                ticket => ticket.status === "Confirmed"
            );

            const availableTypes = event.ticketTypes
                .filter(ticket =>
                    TICKET_TYPES.includes(
                        ticket.name as TicketTypeName
                    )
                )
                .map(ticket => {

                    const sold = confirmedTickets.filter(
                        existing =>
                            existing.ticketType === ticket.name
                    ).length;

                    return {
                        name: ticket.name as TicketTypeName,
                        price: ticket.price,
                        quantity: ticket.quantity - sold
                    };
                })
                .filter(ticket => ticket.quantity > 0);

            if (availableTypes.length === 0) {
                console.log(
                    `Skipped ${event.title}: No ticket inventory.`
                );

                skippedEvents.push(event.title);
                continue;
            }

            // Random user.

            const selectedUser = shuffleArray(
                eligibleUsers
            )[0];

            // Random ticket type with available inventory.

            const selectedType = shuffleArray(
                availableTypes
            )[0];

            // Generate seat.

            const seat = generateSeat(usedSeats);

            if (!seat) {
                skippedEvents.push(event.title);
                continue;
            }

            sampleTickets.push({

                user: selectedUser._id,

                event: event._id,

                organization: event.organization,

                ticketType: selectedType.name,

                seat,

                price: selectedType.price,

                qrToken: randomUUID(),

                status: "Confirmed",

                date: new Date()

            });

            results.push({
                event: event.title,
                user: `${selectedUser.firstName} ${selectedUser.lastName}`,
                seat,
                ticketType: selectedType.name,
                price: selectedType.price
            });
        }

        // ==========================================
        // 5. INSERT TICKETS
        // ==========================================

        if (sampleTickets.length === 0) {
            console.log("No tickets available to insert.");
            return;
        }

        const insertedTickets = await Ticket.insertMany(
            sampleTickets
        );

        // ==========================================
        // 6. UPDATE USERS' BOOKED TICKETS
        // ==========================================

        const userUpdates = insertedTickets.map(ticket => ({
            updateOne: {

                filter: {
                    _id: ticket.user
                },

                update: {
                    $addToSet: {
                        bookedTickets: ticket._id
                    }
                }

            }
        }));

        await User.bulkWrite(userUpdates);

        // ==========================================
        // 7. DISPLAY SUMMARY
        // ==========================================

        console.log("\n========== DRAMA TICKET SUMMARY ==========");

        console.log(
            `Drama events found: ${dramaEvents.length}`
        );

        console.log(
            `Tickets successfully inserted: ${insertedTickets.length}`
        );

        console.log(
            `Events skipped: ${skippedEvents.length}`
        );

        console.log("\nInserted tickets:");

        results.forEach((ticket, index) => {

            console.log(
                `${index + 1}. ${ticket.event}`
            );

            console.log(
                `   User: ${ticket.user}`
            );

            console.log(
                `   Type: ${ticket.ticketType}`
            );

            console.log(
                `   Seat: ${ticket.seat}`
            );

            console.log(
                `   Price: ৳${ticket.price}`
            );
        });

        if (skippedEvents.length > 0) {

            console.log("\nSkipped events:");

            skippedEvents.forEach(event => {
                console.log(`- ${event}`);
            });
        }

        console.log("\nTicket status: Confirmed");
        console.log("QR tokens: Unique");
        console.log("Seats: Unique");

        console.log(
            "\nDrama ticket seeding completed!"
        );

        console.log("==========================================");

    } catch (error) {

        console.error(
            "Drama ticket seeding failed:",
            error
        );

    } finally {

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }

        console.log("MongoDB disconnected.");
    }
};

seedOneTicketPerDramaEvent();
