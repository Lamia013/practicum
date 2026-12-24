import { Request, Response } from "express";
import Event from "../models/Event.js";

// Search events
export const searchEvents = async (
    req: Request,
    res: Response
) => {
    try {
        const query = req.query.q as string;

        if (!query || !query.trim()) {
            return res.status(400).json({
                message: "Search query is required."
            });
        }

        const searchTerm = query.trim();

        const events = await Event.find({
            $or: [
                { title: { $regex: searchTerm, $options: "i" } },
                { venue: { $regex: searchTerm, $options: "i" } },
                { location: { $regex: searchTerm, $options: "i" } },
                { category: { $regex: searchTerm, $options: "i" } },
                { tags: { $regex: searchTerm, $options: "i" } }
            ]
        })
        .sort({ eventDate: 1 })
        .limit(10);

        return res.status(200).json({
            count: events.length,
            events
        });

    } catch (error) {
        console.error("Search error:", error);

        return res.status(500).json({
            message: "Unable to search events."
        });
    }
};