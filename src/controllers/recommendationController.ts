import type { Response } from "express";
import axios from "axios";

import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";

import type { AuthRequest } from "../middleware/authMiddleware.js";

const AI_SERVICE_URL = process.env.AI_RECOMMENDATION_URL;
const AI_SERVICE_API_KEY = process.env.AI_SERVICE_API_KEY;

const getTodayStart = (): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

const getEventText = (event: any): string => {
    return [
        `Event title: ${event.title || ""}`,
        `Category: ${event.category || ""}`,
        `Description: ${event.description || ""}`,
        `Tags: ${(event.tags || []).join(", ")}`,
        `Venue: ${event.venue || ""}`,
        `Location: ${event.location || ""}`
    ].join(". ");
};

const getFallbackRecommendations = async (
    excludedIds: Set<string>
) => {
    const today = getTodayStart();

    const upcomingEvents = await Event.find({
        eventDate: { $gte: today },
        _id: {
            $nin: Array.from(excludedIds)
        }
    });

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

    const ticketCountMap = new Map<string, number>(
        ticketCounts.map((item: any) => [
            item._id.toString(),
            item.ticketCount
        ])
    );

    const favoriteCountMap = new Map<string, number>(
        favoriteCounts.map((item: any) => [
            item._id.toString(),
            item.favoriteCount
        ])
    );

    return upcomingEvents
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

            return b.event._id.toString().localeCompare(
                a.event._id.toString()
            );
        })
        .slice(0, 5)
        .map((item) => ({
            ...item.event.toObject(),
            ticketCount: item.ticketCount,
            favoriteCount: item.favoriteCount
        }));
};

export const getRecommendations = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Please log in to get recommendations."
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // 1. Get the user's selected interests.
        const interests = Array.isArray(user.interests)
            ? user.interests.filter(
                (interest): interest is string =>
                    typeof interest === "string"
            )
            : [];

        // 2. Get only confirmed purchases.
        const purchasedEventIds = await Ticket.distinct(
            "event",
            {
                user: user._id,
                status: "Confirmed"
            }
        );

        // 3. Get favourited events.
        const favoriteEventIds = Array.isArray(user.favoriteEvents)
            ? user.favoriteEvents
            : [];

        const purchasedIds = purchasedEventIds.map(
            (id) => id.toString()
        );

        const favoriteIds = favoriteEventIds.map(
            (id) => id.toString()
        );

        // Exclude purchased and favourited events from recommendations.
        const excludedIds = new Set<string>([
            ...purchasedIds,
            ...favoriteIds
        ]);

        // Get the actual event details for the user's activity history.
        const historyIds = Array.from(excludedIds);

        const historyEvents = historyIds.length > 0
            ? await Event.find({
                _id: { $in: historyIds }
            })
            : [];

        // 4. Build the user's AI profile using whichever signals exist.
        const profileParts: string[] = [];

        if (interests.length > 0) {
            profileParts.push(
                `The user's selected interests are: ${interests.join(", ")}.`
            );
        }

        if (purchasedIds.length > 0) {
            const purchasedSet = new Set(purchasedIds);

            const purchasedEvents = historyEvents.filter(
                (event) => purchasedSet.has(event._id.toString())
            );

            profileParts.push(
                "The user has previously purchased tickets for these events: " +
                purchasedEvents.map(getEventText).join(" ")
            );
        }

        if (favoriteIds.length > 0) {
            const favoriteSet = new Set(favoriteIds);

            const favoriteEvents = historyEvents.filter(
                (event) => favoriteSet.has(event._id.toString())
            );

            profileParts.push(
                "The user has favourited these events: " +
                favoriteEvents.map(getEventText).join(" ")
            );
        }

        // 5. No usable preference information.
        // Use the existing homepage popularity ranking as fallback.
        if (
            profileParts.length === 0 ||
            !AI_SERVICE_URL ||
            !AI_SERVICE_API_KEY
        ) {
            const recommendations =
                await getFallbackRecommendations(excludedIds);

            return res.status(200).json({
                success: true,
                source: "fallback",
                recommendations
            });
        }

        // 6. Find upcoming events that the user has not purchased
        // or favourited.
        const today = getTodayStart();

        const candidateEvents = await Event.find({
            eventDate: { $gte: today },
            _id: {
                $nin: Array.from(excludedIds)
            }
        });

        if (candidateEvents.length === 0) {
            return res.status(200).json({
                success: true,
                source: "ai",
                recommendations: []
            });
        }

        const profileText = profileParts.join("\n\n");

        // 7. Ask the Python AI service to rank the candidates.
        try {
            const response = await axios.post(
                `${AI_SERVICE_URL.replace(/\/$/, "")}/recommend`,
                {
                    profile_text: profileText,
                    events: candidateEvents.map((event) => ({
                        id: event._id.toString(),
                        text: getEventText(event)
                    })),
                    limit: 8
                },
                {
                    headers: {
                        "x-api-key": AI_SERVICE_API_KEY
                    },
                    timeout: 60000
                }
            );

            const eventIds: string[] =
                response.data?.event_ids || [];

            const eventMap = new Map(
                candidateEvents.map((event) => [
                    event._id.toString(),
                    event
                ])
            );

            const recommendations = eventIds
                .map((id) => eventMap.get(id))
                .filter((event) => event !== undefined);

            return res.status(200).json({
                success: true,
                source: "ai",
                recommendations
            });

        } catch (aiError) {
            console.error(
                "AI recommendation service error:",
                aiError
            );

            const recommendations =
                await getFallbackRecommendations(excludedIds);

            return res.status(200).json({
                success: true,
                source: "fallback",
                recommendations
            });
        }

    } catch (error) {
        console.error("Recommendation controller error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to generate recommendations."
        });
    }
};