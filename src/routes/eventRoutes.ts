
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import express, { type Request, type Response } from "express";
import Event from "../models/Event.js";
import { searchEvents } from "../controllers/eventController.js";

const router = express.Router();

// Get today's date at midnight.
const getTodayStart = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

// Get homepage events and top 5 most popular upcoming events.
router.get("/home", async (_req: Request, res: Response) => {
    try {
        const today = getTodayStart();

        // Find the four categories with the highest confirmed ticket sales
        // across all upcoming events.
        const categoryCounts = await Event.aggregate([
            {
                $match: {
                    eventDate: { $gte: today }
                }
            },
            {
                $lookup: {
                    from: Ticket.collection.name,
                    let: { eventId: "$_id" },
                    pipeline: [
                        {
                            $match: {
                                status: "Confirmed",
                                $expr: {
                                    $eq: ["$event", "$$eventId"]
                                }
                            }
                        },
                        {
                            $count: "totalSold"
                        }
                    ],
                    as: "ticketSales"
                }
            },
            {
                $addFields: {
                    totalSold: {
                        $ifNull: [
                            { $arrayElemAt: ["$ticketSales.totalSold", 0] },
                            0
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: "$category",
                    totalSold: { $sum: "$totalSold" }
                }
            },
            {
                $sort: {
                    totalSold: -1,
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

        // Fetch all upcoming events for ranking.
        const upcomingEvents = await Event.find({
            eventDate: { $gte: today }
        });

        // Count confirmed tickets sold for each event.
        const ticketCounts = await Ticket.aggregate([
            {
                $match: {
                    status: "Confirmed"
                }
            },
            {
                $group: {
                    _id: "$event",
                    ticketCount: { $sum: 1 }
                }
            }
        ]);

        // Count user favourites for each event.
        const favoriteCounts = await User.aggregate([
            {
                $unwind: "$favoriteEvents"
            },
            {
                $group: {
                    _id: "$favoriteEvents",
                    favoriteCount: { $sum: 1 }
                }
            }
        ]);

        // Create ticket count lookup map.
        const ticketCountMap = new Map<string, number>(
            ticketCounts.map((item) => [
                item._id.toString(),
                item.ticketCount
            ])
        );

        // Create favourite count lookup map.
        const favoriteCountMap = new Map<string, number>(
            favoriteCounts.map((item) => [
                item._id.toString(),
                item.favoriteCount
            ])
        );

        // Rank upcoming events:
        // 1. Most confirmed tickets.
        // 2. Most favourites.
        // 3. Newest event.
        const rankedEvents = upcomingEvents
            .map((event) => {
                const eventId = event._id.toString();

                return {
                    event,
                    ticketCount: ticketCountMap.get(eventId) || 0,
                    favoriteCount: favoriteCountMap.get(eventId) || 0
                };
            })
            .sort((a, b) => {
                if (b.ticketCount !== a.ticketCount) {
                    return b.ticketCount - a.ticketCount;
                }

                if (b.favoriteCount !== a.favoriteCount) {
                    return b.favoriteCount - a.favoriteCount;
                }

                // Final tie-breaker: event ID.
                return b.event._id.toString().localeCompare(
                    a.event._id.toString()
                );
            });

        // Get the top 5 events for the image slider.
        const top5Events = rankedEvents.slice(0, 5);


        const featuredEvents = top5Events.map((item) => ({
            ...item.event.toObject(),
            ticketCount: item.ticketCount,
            favoriteCount: item.favoriteCount
        }));

        // Do not exclude the featured event.
        const events = await Event.find({
            category: { $in: selectedCategories },
            eventDate: { $gte: today }
        }).sort({
            createdAt: -1
        });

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

// Get upcoming events by category.
// Includes featured events.
router.get(
    "/category/:category",
    async (req: Request, res: Response) => {
        try {
            const category = req.params.category;
            const today = getTodayStart();

            const events = await Event.find({
                category: {
                    $regex: `^${category}$`,
                    $options: "i"
                },
                eventDate: { $gte: today }
            }).sort({
                createdAt: -1
            });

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
    }
);

// Get categories that have upcoming events.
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

// Search events.
router.get("/search", searchEvents);

// Get event by ID.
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
