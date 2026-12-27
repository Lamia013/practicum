import { Response } from "express";
import mongoose from "mongoose";

import Event from "../models/Event.js";
import Ticket, {
    TICKET_TYPES,
    type TicketTypeName
} from "../models/Ticket.js";
import Feedback from "../models/Feedback.js";

import { OrganizationRequest } from "../middleware/organizationMiddleware.js";

const EVENT_CATEGORIES = [
    "Exhibition",
    "Technology",
    "Academic",
    "Cultural",
    "Children",
    "Anime",
    "Concert",
    "Drama",
    "Sports",
    "Other"
];

interface EventInput {
    title: string;
    venue: string;
    location: string;
    category: string;
    tags: string[];
    description: string;
    image: string;
    eventDate: Date;
    totalSeats: number;
    ticketTypes: {
        name: TicketTypeName;
        price: number;
        quantity: number;
    }[];
}

function validateEventInput(body: Record<string, unknown>): {
    data?: EventInput;
    error?: string;
} {
    const title = String(body.title ?? "").trim();
    const venue = String(body.venue ?? "").trim();
    const location = String(body.location ?? "").trim();
    const category = String(body.category ?? "").trim();
    const description = String(body.description ?? "").trim();

    const image = String(body.image ?? "/assets/e2.webp").trim();

    const eventDate = new Date(String(body.eventDate ?? ""));
    const totalSeats = Number(body.totalSeats);

    let tags: string[] = [];

    if (Array.isArray(body.tags)) {
        tags = body.tags
            .map((tag) => String(tag).trim())
            .filter(Boolean);
    } else if (typeof body.tags === "string") {
        tags = body.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean);
    }

    if (!title || !venue || !location || !description) {
        return {
            error: "Title, venue, location, and description are required."
        };
    }

    if (!EVENT_CATEGORIES.includes(category)) {
        return {
            error: "Please select a valid event category."
        };
    }

    if (Number.isNaN(eventDate.getTime())) {
        return {
            error: "Please provide a valid event date and time."
        };
    }

    if (eventDate.getTime() <= Date.now()) {
        return {
            error: "Event date and time must be in the future. Past dates and times are not allowed."
        };
    }

    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
        return {
            error: "Total seats must be a positive whole number."
        };
    }

    if (!Array.isArray(body.ticketTypes) || body.ticketTypes.length === 0) {
        return {
            error: "At least one ticket type is required."
        };
    }

    const ticketTypes: EventInput["ticketTypes"] = [];

    for (const item of body.ticketTypes) {
        if (!item || typeof item !== "object") {
            return {
                error: "Invalid ticket type information."
            };
        }

        const ticket = item as Record<string, unknown>;

        const name = String(ticket.name ?? "").trim() as TicketTypeName;
        const price = Number(ticket.price);
        const quantity = Number(ticket.quantity);

        if (!TICKET_TYPES.includes(name as typeof TICKET_TYPES[number])) {
            return {
                error: `Invalid ticket type: ${name}.`
            };
        }

        if (!Number.isFinite(price) || price < 0) {
            return {
                error: `Invalid price for ${name}.`
            };
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return {
                error: `Quantity for ${name} must be at least 1.`
            };
        }

        if (ticketTypes.some((existing) => existing.name === name)) {
            return {
                error: `Duplicate ticket type: ${name}.`
            };
        }

        ticketTypes.push({
            name,
            price,
            quantity
        });
    }

    return {
        data: {
            title,
            venue,
            location,
            category,
            tags,
            description,
            image,
            eventDate,
            totalSeats,
            ticketTypes
        }
    };
}

// ============================================
// GET ALL EVENTS BELONGING TO ORGANIZATION
// ============================================

export const getOrganizationEvents = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required."
            });
        }

        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const search = String(req.query.search ?? "").trim();

        const filter: Record<string, unknown> = {
            organization: new mongoose.Types.ObjectId(organizationId)
        };

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { venue: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } }
            ];
        }

        const [events, total] = await Promise.all([
            Event.find(filter)
                .sort({ eventDate: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            Event.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            events,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error("Get organization events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve organization events."
        });
    }
};

// ============================================
// GET ONE ORGANIZATION EVENT
// ============================================

export const getOrganizationEventById = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;
        const { eventId } = req.params;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required."
            });
        }

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findOne({
            _id: eventId,
            organization: organizationId
        });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not have permission to access it."
            });
        }

        return res.status(200).json({
            success: true,
            event
        });

    } catch (error) {
        console.error("Get organization event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve event."
        });
    }
};

// ============================================
// CREATE ORGANIZATION EVENT
// ============================================

export const createOrganizationEvent = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required."
            });
        }

        const validation = validateEventInput(req.body);

        if (validation.error || !validation.data) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const event = await Event.create({
            ...validation.data,

            // Always use the authenticated organization.
            // Never accept organization ownership from the request body.
            organization: organizationId
        });

        return res.status(201).json({
            success: true,
            message: "Event created successfully.",
            event
        });

    } catch (error) {
        console.error("Create organization event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create event."
        });
    }
};

// ============================================
// UPDATE ORGANIZATION EVENT
// ============================================

export const updateOrganizationEvent = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;
        const { eventId } = req.params;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required."
            });
        }

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        // Find the event using BOTH its ID and the logged-in organization.
        const event = await Event.findOne({
            _id: eventId,
            organization: organizationId
        });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not have permission to edit it."
            });
        }

        // Merge existing event values with submitted changes.
        // This allows PATCH requests to update only selected fields.
        const mergedData = {
            title: event.title,
            venue: event.venue,
            location: event.location,
            category: event.category,
            tags: event.tags,
            description: event.description,
            image: event.image,
            eventDate: event.eventDate,
            totalSeats: event.totalSeats,
            ticketTypes: event.ticketTypes.map((ticket) => ({
                name: ticket.name,
                price: ticket.price,
                quantity: ticket.quantity
            })),
            ...req.body
        };

        const validation = validateEventInput(mergedData);

        if (validation.error || !validation.data) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const updatedData = validation.data;

        // Count tickets that are not cancelled.
        const activeTickets = await Ticket.countDocuments({
            event: event._id,
            status: { $ne: "Cancelled" }
        });

        if (updatedData.totalSeats < activeTickets) {
            return res.status(400).json({
                success: false,
                message: `Total seats cannot be lower than the ${activeTickets} existing active tickets.`
            });
        }

        // Check ticket quantities against existing bookings.
        const existingTicketCounts = await Ticket.aggregate([
            {
                $match: {
                    event: event._id,
                    status: { $ne: "Cancelled" }
                }
            },
            {
                $group: {
                    _id: "$ticketType",
                    count: { $sum: 1 }
                }
            }
        ]);

        for (const existing of existingTicketCounts) {
            const updatedType = updatedData.ticketTypes.find(
                (type) => type.name === existing._id
            );

            if (!updatedType) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot remove ${existing._id}. Existing tickets have already been issued for this ticket type.`
                });
            }

            if (updatedType.quantity < existing.count) {
                return res.status(400).json({
                    success: false,
                    message: `The quantity for ${existing._id} cannot be lower than its ${existing.count} existing tickets.`
                });
            }
        }

        // Event date and time can be changed here.
        // Existing tickets and payment records are not modified.
        Object.assign(event, updatedData);

        await event.save();

        return res.status(200).json({
            success: true,
            message: "Event updated successfully.",
            event
        });

    } catch (error) {
        console.error("Update organization event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update event."
        });
    }
};

// ============================================
// DELETE ORGANIZATION EVENT
// ============================================

export const deleteOrganizationEvent = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;
        const { eventId } = req.params;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Organization authentication required."
            });
        }

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findOne({
            _id: eventId,
            organization: organizationId
        });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not have permission to delete it."
            });
        }

        // Do not delete an event if ticket records exist.
        // Payment history may reference those tickets.
        const existingTickets = await Ticket.exists({
            event: event._id
        });

        if (existingTickets) {
            return res.status(400).json({
                success: false,
                message: "This event cannot be deleted because ticket records already exist."
            });
        }

        // Preserve feedback history as well.
        const existingFeedback = await Feedback.exists({
            event: event._id
        });

        if (existingFeedback) {
            return res.status(400).json({
                success: false,
                message: "This event cannot be deleted because feedback records already exist."
            });
        }

        await Event.deleteOne({
            _id: event._id,
            organization: organizationId
        });

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully."
        });

    } catch (error) {
        console.error("Delete organization event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete event."
        });
    }
};
