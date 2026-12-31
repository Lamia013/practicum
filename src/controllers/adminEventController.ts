
import mongoose from "mongoose";
import type { Response } from "express";

import Event from "../models/Event.js";
import Organization from "../models/Organization.js";
import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";
import Feedback from "../models/Feedback.js";

import type { AdminRequest } from "../middleware/adminMiddleware.js";

// Escape special characters before using search text in a regular expression.
const escapeRegex = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/events
export const getAllEvents = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const search = String(req.query.search || "").trim();
        const filter: Record<string, any> = {};

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");

            filter.$or = [
                { title: regex },
                { venue: regex },
                { location: regex },
                { category: regex }
            ];
        }

        const [events, total] = await Promise.all([
            Event.find(filter)
                .populate("organization", "orgName shortName email")
                .sort({ eventDate: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Event.countDocuments(filter)
        ]);

        // Get the number of purchased tickets for the events on this page.
        const eventIds = events.map(event => event._id);

        const ticketCounts = await Ticket.aggregate([
            {
                $match: {
                    event: { $in: eventIds },
                    status: "Confirmed"
                }
            },
            {
                $group: {
                    _id: "$event",
                    count: { $sum: 1 }
                }
            }
        ]);

        const ticketCountMap = new Map(
            ticketCounts.map(item => [
                String(item._id),
                item.count
            ])
        );

        // Add occupiedSeats to every event.
        const eventsWithOccupiedSeats = events.map(event => ({
            ...event,
            occupiedSeats: ticketCountMap.get(String(event._id)) ?? 0
        }));

        return res.status(200).json({
            success: true,
            events: eventsWithOccupiedSeats,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Get all events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve events."
        });
    }
};

// GET /api/admin/events/:eventId
export const getEventById = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const eventId = String(req.params.eventId || "");

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findById(eventId)
            .populate("organization", "orgName shortName email phoneNumbers");

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        const [ticketCount, paymentCount, feedbackCount] = await Promise.all([
            Ticket.countDocuments({
                event: eventId,
                status: "Confirmed"
            }),
            Payment.countDocuments({ event: eventId }),
            Feedback.countDocuments({ event: eventId })
        ]);

        return res.status(200).json({
            success: true,
            event,
            activity: {
                tickets: ticketCount,
                payments: paymentCount,
                feedback: feedbackCount
            }
        });
    } catch (error) {
        console.error("Get event details error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve event details."
        });
    }
};

// POST /api/admin/events
export const createEvent = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const {
            title,
            venue,
            location,
            category,
            tags,
            description,
            image,
            eventDate,
            totalSeats,
            ticketTypes,
            organization
        } = req.body;

        if (
            !title?.trim() ||
            !venue?.trim() ||
            !location?.trim() ||
            !category ||
            !description?.trim() ||
            !eventDate ||
            totalSeats === undefined ||
            !organization
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required event fields."
            });
        }

        if (!mongoose.isValidObjectId(organization)) {
            return res.status(400).json({
                success: false,
                message: "Invalid organization ID."
            });
        }

        if (!Array.isArray(ticketTypes) || ticketTypes.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one ticket type is required."
            });
        }

        if (!Array.isArray(tags)) {
            return res.status(400).json({
                success: false,
                message: "Tags must be an array."
            });
        }

        if (
            !Number.isFinite(Number(totalSeats)) ||
            Number(totalSeats) < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Total seats must be at least 1."
            });
        }

        if (Number.isNaN(new Date(eventDate).getTime())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid event date."
            });
        }

        const organizationExists = await Organization.exists({
            _id: organization
        });

        if (!organizationExists) {
            return res.status(404).json({
                success: false,
                message: "Selected organization was not found."
            });
        }

        const event = await Event.create({
            title: title.trim(),
            venue: venue.trim(),
            location: location.trim(),
            category,
            tags: tags.map((tag: unknown) => String(tag).trim()).filter(Boolean),
            description: description.trim(),
            image: image?.trim() || "/assets/e2.webp",
            eventDate: new Date(eventDate),
            totalSeats: Number(totalSeats),
            ticketTypes,
            organization
        });

        const populatedEvent = await Event.findById(event._id)
            .populate("organization", "orgName shortName email");

        return res.status(201).json({
            success: true,
            message: "Event created successfully.",
            event: populatedEvent
        });
    } catch (error: any) {
        console.error("Create event error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create event."
        });
    }
};

// PATCH /api/admin/events/:eventId
export const updateEvent = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const eventId = String(req.params.eventId || "");

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const existingEvent = await Event.findById(eventId);

        if (!existingEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        const allowedFields = [
            "title",
            "venue",
            "location",
            "category",
            "tags",
            "description",
            "image",
            "eventDate",
            "totalSeats",
            "ticketTypes",
            "organization"
        ];

        const updates: Record<string, unknown> = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields were provided to update."
            });
        }

        if (updates.title !== undefined) {
            if (typeof updates.title !== "string" || !updates.title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Event title cannot be empty."
                });
            }
            updates.title = updates.title.trim();
        }

        if (updates.venue !== undefined) {
            if (typeof updates.venue !== "string" || !updates.venue.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Venue cannot be empty."
                });
            }
            updates.venue = updates.venue.trim();
        }

        if (updates.location !== undefined) {
            if (typeof updates.location !== "string" || !updates.location.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Location cannot be empty."
                });
            }
            updates.location = updates.location.trim();
        }

        if (updates.description !== undefined) {
            if (
                typeof updates.description !== "string" ||
                !updates.description.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Description cannot be empty."
                });
            }
            updates.description = updates.description.trim();
        }

        if (updates.tags !== undefined && !Array.isArray(updates.tags)) {
            return res.status(400).json({
                success: false,
                message: "Tags must be an array."
            });
        }

        if (Array.isArray(updates.tags)) {
            updates.tags = updates.tags
                .map((tag: unknown) => String(tag).trim())
                .filter(Boolean);
        }

        if (
            updates.ticketTypes !== undefined &&
            (!Array.isArray(updates.ticketTypes) || updates.ticketTypes.length === 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one ticket type is required."
            });
        }

        if (updates.totalSeats !== undefined) {
            if (
                !Number.isFinite(Number(updates.totalSeats)) ||
                Number(updates.totalSeats) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Total seats must be at least 1."
                });
            }
            updates.totalSeats = Number(updates.totalSeats);
        }

        if (updates.eventDate !== undefined) {
            const date = new Date(String(updates.eventDate));

            if (Number.isNaN(date.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid event date."
                });
            }

            updates.eventDate = date;
        }

        if (updates.organization !== undefined) {
            if (!mongoose.isValidObjectId(updates.organization)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid organization ID."
                });
            }

            const organizationExists = await Organization.exists({
                _id: updates.organization
            });

            if (!organizationExists) {
                return res.status(404).json({
                    success: false,
                    message: "Selected organization was not found."
                });
            }
        }

        const updatedEvent = await Event.findByIdAndUpdate(
            eventId,
            { $set: updates },
            { new: true, runValidators: true }
        ).populate("organization", "orgName shortName email");

        return res.status(200).json({
            success: true,
            message: "Event updated successfully.",
            event: updatedEvent
        });
    } catch (error: any) {
        console.error("Update event error:", error);

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update event."
        });
    }
};

// DELETE /api/admin/events/:eventId
export const deleteEvent = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const eventId = String(req.params.eventId || "");

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        const [ticketCount, paymentCount, feedbackCount] = await Promise.all([
            Ticket.countDocuments({ event: eventId }),
            Payment.countDocuments({ event: eventId }),
            Feedback.countDocuments({ event: eventId })
        ]);

        if (ticketCount > 0 || paymentCount > 0 || feedbackCount > 0) {
            return res.status(409).json({
                success: false,
                message:
                    "This event cannot be deleted because it has related tickets, payments, or feedback. You can edit the event instead.",
                activity: {
                    tickets: ticketCount,
                    payments: paymentCount,
                    feedback: feedbackCount
                }
            });
        }

        await Event.findByIdAndDelete(eventId);

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully."
        });
    } catch (error) {
        console.error("Delete event error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete event."
        });
    }
};
