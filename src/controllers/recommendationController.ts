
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

// Add preference weight to an event category.
const addCategoryWeight = (
    weights: Map<string, number>,
    category: string,
    weight: number
) => {
    const normalizedCategory = category.trim();

    if (!normalizedCategory) return;

    weights.set(
        normalizedCategory,
        (weights.get(normalizedCategory) || 0) + weight
    );
};

// Fallback recommendation system.
const getFallbackRecommendations = async (
    excludedIds: Set<string>,
    categoryWeights: Map<string, number>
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
                favoriteCount: favoriteCountMap.get(eventId) || 0,
                categoryWeight:
                    categoryWeights.get(event.category) || 0
            };
        })
        .sort((a, b) => {

            // Personal category preferences come first.
            if (b.categoryWeight !== a.categoryWeight) {
                return b.categoryWeight - a.categoryWeight;
            }

            // Popularity breaks ties.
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
        .slice(0, 8)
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

        // 1. Get selected interests.
        const interests = Array.isArray(user.interests)
            ? user.interests.filter(
                (interest): interest is string =>
                    typeof interest === "string"
            )
            : [];

        // 2. Get confirmed purchases.
        const purchasedEventIds = await Ticket.distinct(
            "event",
            {
                user: user._id,
                status: "Confirmed"
            }
        );

        // 3. Get favourites.
        const favoriteEventIds = Array.isArray(user.favoriteEvents)
            ? user.favoriteEvents
            : [];

        const purchasedIds = purchasedEventIds.map(
            (id) => id.toString()
        );

        const favoriteIds = favoriteEventIds.map(
            (id) => id.toString()
        );

        // 4. Exclude previously purchased and favourited events.
        const excludedIds = new Set<string>([
            ...purchasedIds,
            ...favoriteIds
        ]);

        // 5. Fetch event history.
        const historyIds = Array.from(excludedIds);

        const historyEvents = historyIds.length > 0
            ? await Event.find({
                _id: { $in: historyIds }
            })
            : [];

        // 6. Calculate category preference weights.
        const categoryWeights = new Map<string, number>();

        // Explicit interests: weight 5.
        interests.forEach((category) => {
            addCategoryWeight(
                categoryWeights,
                category,
                5
            );
        });

        const purchasedSet = new Set(purchasedIds);
        const favoriteSet = new Set(favoriteIds);

        // Favourited events: weight 3.
        const favoriteEvents = historyEvents.filter(
            (event) => favoriteSet.has(event._id.toString())
        );

        favoriteEvents.forEach((event) => {
            addCategoryWeight(
                categoryWeights,
                event.category,
                3
            );
        });

        // Purchased events: weight 1.
        const purchasedEvents = historyEvents.filter(
            (event) => purchasedSet.has(event._id.toString())
        );

        purchasedEvents.forEach((event) => {
            addCategoryWeight(
                categoryWeights,
                event.category,
                1
            );
        });

        // 7. Build semantic AI profile.
        const profileParts: string[] = [];

        if (interests.length > 0) {
            profileParts.push(
                `The user's selected interests are: ${interests.join(", ")}.`
            );
        }

        if (favoriteEvents.length > 0) {
            profileParts.push(
                "The user has favourited these events: " +
                favoriteEvents.map(getEventText).join(" ")
            );
        }

        if (purchasedEvents.length > 0) {
            profileParts.push(
                "The user has previously purchased tickets for these events: " +
                purchasedEvents.map(getEventText).join(" ")
            );
        }

        // 8. Use fallback if there are no preferences
        // or AI service configuration is unavailable.
        if (
            categoryWeights.size === 0 ||
            !AI_SERVICE_URL ||
            !AI_SERVICE_API_KEY
        ) {
            const recommendations =
                await getFallbackRecommendations(
                    excludedIds,
                    categoryWeights
                );

            return res.status(200).json({
                success: true,
                source: "fallback",
                recommendations
            });
        }

        // 9. Fetch eligible upcoming events.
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

        // 10. Send profile, categories and events to Python AI.
        try {
            const response = await axios.post(
                `${AI_SERVICE_URL.replace(/\/$/, "")}/recommend`,
                {
                    profile_text: profileParts.join("\n\n"),
                    category_weights: Object.fromEntries(
                        categoryWeights
                    ),
                    events: candidateEvents.map((event) => ({
                        id: event._id.toString(),
                        category: event.category,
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
                await getFallbackRecommendations(
                    excludedIds,
                    categoryWeights
                );

            return res.status(200).json({
                success: true,
                source: "fallback",
                recommendations
            });
        }

    } catch (error) {
        console.error(
            "Recommendation controller error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to generate recommendations."
        });
    }
};
