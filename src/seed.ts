import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "node:dns";
import bcrypt from "bcryptjs";

import User from "./models/User.js";
import Organization from "./models/Organization.js";
import Admin from "./models/Admin.js";
import Event from "./models/Event.js";
import Ticket from "./models/Ticket.js";
import Payment from "./models/Payment.js";
import Feedback from "./models/Feedback.js";

dotenv.config();
dns.setServers(["1.1.1.1", "1.0.0.1"]);

async function seedDatabase() {
    try {
        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            throw new Error("DATABASE_URL is missing.");
        }

        await mongoose.connect(databaseUrl);
        console.log("Connected to MongoDB Atlas.");

        // Prevent accidental duplicate seed data
        const existingUser = await User.findOne({
            email: "lamia@example.com"
        });

        if (existingUser) {
            throw new Error(
                "Sample data already exists. Seed operation stopped."
            );
        }

        // Hash sample passwords
        const hashedPassword = await bcrypt.hash("Test12345!", 10);

        // 1. CREATE ADMIN
        const admin = await Admin.create({
            firstName: "System",
            lastName: "Admin",
            email: "admin@example.com",
            password: hashedPassword,
            phoneNumbers: ["01710000001"]
        });

        // 2. CREATE ORGANIZATIONS
        const organizations = await Organization.insertMany([
            {
                firstName: "Rahim",
                lastName: "Ahmed",
                email: "rahim@events.com",
                password: hashedPassword,
                location: {
                    city: "Dhaka",
                    road: "Gulshan Avenue",
                    zipCode: "1212"
                },
                website: "https://example.com",
                phoneNumbers: ["01710000002", "01810000002"],
                managedBy: admin._id
            },
            {
                firstName: "Nusrat",
                lastName: "Jahan",
                email: "nusrat@events.com",
                password: hashedPassword,
                location: {
                    city: "Chattogram",
                    road: "GEC Circle",
                    zipCode: "4000"
                },
                website: "https://example.org",
                phoneNumbers: ["01710000003"]
            }
        ]);

        // 3. CREATE USERS
        const users = await User.insertMany([
            {
                firstName: "Lamia",
                lastName: "Jamal",
                email: "lamia@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000004"],
                favoriteEvents: [],
                bookedTickets: []
            },
            {
                firstName: "Sadia",
                lastName: "Islam",
                email: "sadia@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000005"],
                favoriteEvents: [],
                bookedTickets: []
            },
            {
                firstName: "Tanvir",
                lastName: "Hasan",
                email: "tanvir@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000006"],
                favoriteEvents: [],
                bookedTickets: []
            }
        ]);

        // 4. CHECK INSERTED RECORDS
        const org1 = organizations[0];
        const org2 = organizations[1];

        const user1 = users[0];
        const user2 = users[1];
        const user3 = users[2];

        if (!org1 || !org2 || !user1 || !user2 || !user3) {
            throw new Error("Failed to create organizations or users.");
        }

        // 5. CREATE EVENTS
        const events = await Event.insertMany([
            {
                title: "Dhaka Music Festival 2027",
                venue: "Army Stadium, Dhaka",
                category: "Music",
                tags: ["Music", "Concert", "Live"],
                description: "An exciting live music festival featuring local artists.",
                totalSeats: 1000,
                organization: org1._id,
                managedBy: admin._id
            },
            {
                title: "Tech Summit Bangladesh",
                venue: "BICC, Dhaka",
                category: "Technology",
                tags: ["Technology", "IT", "Conference"],
                description: "Explore technology, innovation and software development.",
                totalSeats: 500,
                organization: org1._id
            },
            {
                title: "Art and Photography Exhibition",
                venue: "Zainul Gallery, Dhaka",
                category: "Art",
                tags: ["Art", "Photography", "Exhibition"],
                description: "A creative exhibition showcasing photography and artwork.",
                totalSeats: 200,
                organization: org2._id
            },
            {
                title: "Chattogram Food Carnival",
                venue: "Bali Arcade, Chattogram",
                category: "Food",
                tags: ["Food", "Festival", "Entertainment"],
                description: "Discover delicious food and local culinary experiences.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "University Career Fair 2027",
                venue: "IUBAT, Uttara",
                category: "Education",
                tags: ["Career", "Education", "Networking"],
                description: "Meet employers and explore career opportunities.",
                totalSeats: 300,
                organization: org1._id
            }
        ]);

        // 6. CHECK INSERTED EVENTS
        const event1 = events[0];
        const event2 = events[1];
        const event3 = events[2];
        const event4 = events[3];
        const event5 = events[4];

        if (!event1 || !event2 || !event3 || !event4 || !event5) {
            throw new Error("Failed to create events.");
        }

        // 7. CREATE TICKETS
        const tickets = await Ticket.insertMany([
            {
                user: user1._id,
                event: event1._id,
                organization: org1._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user1._id,
                event: event2._id,
                organization: org1._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user2._id,
                event: event3._id,
                organization: org2._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user3._id,
                event: event4._id,
                organization: org2._id,
                status: "Pending",
                date: new Date()
            }
        ]);

        // 8. CHECK INSERTED TICKETS
        const ticket1 = tickets[0];
        const ticket2 = tickets[1];
        const ticket3 = tickets[2];
        const ticket4 = tickets[3];

        if (!ticket1 || !ticket2 || !ticket3 || !ticket4) {
            throw new Error("Failed to create tickets.");
        }

        // 9. UPDATE USER FAVOURITES AND BOOKINGS
        user1.favoriteEvents = [event1._id, event3._id];
        user1.bookedTickets = [ticket1._id, ticket2._id];
        await user1.save();

        user2.favoriteEvents = [event2._id, event4._id];
        user2.bookedTickets = [ticket3._id];
        await user2.save();

        user3.favoriteEvents = [event5._id];
        user3.bookedTickets = [ticket4._id];
        await user3.save();

        // 10. CREATE PAYMENTS
        await Payment.insertMany([
            {
                user: user1._id,
                amount: 1500,
                method: "Card",
                date: new Date()
            },
            {
                user: user1._id,
                amount: 2000,
                method: "bKash",
                date: new Date()
            },
            {
                user: user2._id,
                amount: 1200,
                method: "Nagad",
                date: new Date()
            },
            {
                user: user3._id,
                amount: 800,
                method: "Card",
                date: new Date()
            }
        ]);

        // 11. CREATE FEEDBACK
        await Feedback.insertMany([
            {
                user: user1._id,
                event: event1._id,
                organization: org1._id,
                rating: 5,
                comment: "Amazing music and a wonderful experience!",
                date: new Date()
            },
            {
                user: user2._id,
                event: event3._id,
                organization: org2._id,
                rating: 4,
                comment: "Beautiful artwork and a well-organized exhibition.",
                date: new Date()
            },
            {
                user: user3._id,
                event: event4._id,
                organization: org2._id,
                rating: 5,
                comment: "Great food and a fantastic atmosphere!",
                date: new Date()
            }
        ]);

        console.log("Sample database data inserted successfully!");

    } catch (error) {
        console.error("Database seeding failed:", error);

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log("MongoDB connection closed.");
        }
    }
}

seedDatabase();