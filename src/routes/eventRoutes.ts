import express, { type Request, type Response } from "express";
import Event from "../models/Event.js";
import { searchEvents } from "../controllers/eventController.js";

const router = express.Router();

// Get all events
router.get("/home", async (_req: Request, res: Response) => {
    try {
        // Get the top four categories based on event count
        const categoryCounts = await Event.aggregate([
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

        // Fetch events belonging to the selected categories
        const events = await Event.find({
            category: { $in: selectedCategories }
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            categories: selectedCategories,
            events
        });

    } catch (error) {
        console.error("Homepage events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load homepage events."
        });
    }
});

// Get events by category
router.get("/category/:category", async (req: Request, res: Response) => {
    try {
        const category = req.params.category;

        const events = await Event.find({
            category: {
                $regex: `^${category}$`,
                $options: "i"
            }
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

// Get all available categories
router.get("/categories", async (_req: Request, res: Response) => {
    try {
        const categories = await Event.distinct("category");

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
        return res.status(500).json({
            success: false,
            message: "Failed to fetch event"
        });
    }
});
export default router;