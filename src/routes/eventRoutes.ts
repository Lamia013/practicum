import Ticket from "../models/Ticket.js";
import express, { type Request, type Response } from "express";
import Event from "../models/Event.js";
import { searchEvents } from "../controllers/eventController.js";

const router = express.Router();

// Get today's date at midnight
const getTodayStart = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

// Get homepage events and top 5 most-booked upcoming events
router.get("/home", async (_req: Request, res: Response) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Find the four most popular categories with upcoming events
        const categoryCounts = await Event.aggregate([
            {
                $match: {
                    eventDate: { $gte: today }
                }
            },
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: {
                    count: -1,
                    _id: 1
                }
            },
            {
                $limit: 4
            }
        ]);

        const selectedCategories = categoryCounts.map(
            (item) => item._id
        );

        // Fetch upcoming events for homepage categories
        const events = await Event.find({
            category: { $in: selectedCategories },
            eventDate: { $gte: today }
        }).sort({ createdAt: -1 });

        // Count confirmed bookings for each event
        const bookingCounts = await Ticket.aggregate([
            {
                $match: {
                    status: "Confirmed"
                }
            },
            {
                $group: {
                    _id: "$event",
                    bookingCount: { $sum: 1 }
                }
            },
            {
                $sort: {
                    bookingCount: -1
                }
            }
        ]);

        // Get IDs of events that have confirmed bookings
        const bookedEventIds = bookingCounts.map(
            (item) => item._id
        );

        // Fetch only upcoming events that have bookings
        const bookedEvents = await Event.find({
            _id: { $in: bookedEventIds },
            eventDate: { $gte: today }
        });

        // Match each event with its booking count
        const bookingCountMap = new Map(
            bookingCounts.map((item) => [
                item._id.toString(),
                item.bookingCount
            ])
        );

        // Sort by bookings (highest first) and select 5
        const featuredEvents = bookedEvents
            .map((event) => ({
                ...event.toObject(),
                bookingCount: bookingCountMap.get(
                    event._id.toString()
                ) || 0
            }))
            .sort((a, b) => b.bookingCount - a.bookingCount)
            .slice(0, 5);

        return res.status(200).json({
            success: true,
            categories: selectedCategories,
            events,
            featuredEvents
        });

    } catch (error) {
        console.error("Homepage events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load homepage events."
        });
    }
});

// Get upcoming events by category
router.get("/category/:category", async (req: Request, res: Response) => {
    try {
        const category = req.params.category;
        const today = getTodayStart();

        const events = await Event.find({
            category: {
                $regex: `^${category}$`,
                $options: "i"
            },
            eventDate: { $gte: today }
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            events
        });

    } catch (error) {
        console.error("Category events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load category events."
        });
    }
});

// Get categories that have upcoming events
router.get("/categories", async (_req: Request, res: Response) => {
    try {
        const today = getTodayStart();

        const categories = await Event.distinct("category", {
            eventDate: { $gte: today }
        });

        return res.status(200).json({
            success: true,
            categories
        });

    } catch (error) {
        console.error("Categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch categories."
        });
    }
});

// Search events
router.get("/search", searchEvents);

// Get event by ID
router.get("/:id", async (req: Request, res: Response) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        return res.status(200).json({
            success: true,
            event
        });

    } catch (error) {
        console.error("Get event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch event"
        });
    }
});

export default router;
