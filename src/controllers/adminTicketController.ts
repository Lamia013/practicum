
import mongoose from "mongoose";
import type { Response } from "express";

import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import Event from "../models/Event.js";

import type { AdminRequest } from "../middleware/adminMiddleware.js";

const escapeRegex = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/tickets
export const getAllTickets = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const search = String(req.query.search || "").trim();
        const status = String(req.query.status || "").trim();

        const filter: Record<string, any> = {};

        if (status) {
            if (!["Pending", "Confirmed", "Cancelled"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ticket status."
                });
            }

            filter.status = status;
        }

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");

            const [matchingUsers, matchingEvents] = await Promise.all([
                User.find({
                    $or: [
                        { firstName: regex },
                        { lastName: regex },
                        { email: regex }
                    ]
                }).select("_id").lean(),

                Event.find({
                    $or: [
                        { title: regex },
                        { venue: regex },
                        { location: regex }
                    ]
                }).select("_id").lean()
            ]);

            const searchConditions: Record<string, any>[] = [
                { ticketType: regex },
                { seat: regex },
                { qrToken: regex }
            ];

            if (mongoose.isValidObjectId(search)) {
                searchConditions.push({ _id: search });
            }

            if (matchingUsers.length) {
                searchConditions.push({
                    user: { $in: matchingUsers.map(user => user._id) }
                });
            }

            if (matchingEvents.length) {
                searchConditions.push({
                    event: { $in: matchingEvents.map(event => event._id) }
                });
            }

            filter.$or = searchConditions;
        }

        const [tickets, total] = await Promise.all([
            Ticket.find(filter)
                .populate("user", "firstName lastName email phoneNumbers")
                .populate("event", "title venue location eventDate")
                .populate("organization", "firstName lastName email")
                .sort({ date: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Ticket.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            tickets,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Get all tickets error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve tickets."
        });
    }
};

// GET /api/admin/tickets/:ticketId
export const getTicketById = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const ticketId = String(req.params.ticketId || "");

        if (!mongoose.isValidObjectId(ticketId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID."
            });
        }

        const ticket = await Ticket.findById(ticketId)
            .populate("user", "firstName lastName email phoneNumbers")
            .populate("event", "title venue location eventDate totalSeats")
            .populate("organization", "firstName lastName email")
            .populate("overseenBy", "firstName lastName email");

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found."
            });
        }

        const payments = await Payment.find({
            tickets: ticketId
        })
            .select(
                "tranId amount method status date valId bankTranId"
            )
            .sort({ date: -1 });

        return res.status(200).json({
            success: true,
            ticket,
            payments
        });
    } catch (error) {
        console.error("Get ticket details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve ticket details."
        });
    }
};

// PATCH /api/admin/tickets/:ticketId/status
export const updateTicketStatus = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const ticketId = String(req.params.ticketId || "");
        const { status } = req.body;

        if (!mongoose.isValidObjectId(ticketId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID."
            });
        }

        if (!["Pending", "Confirmed", "Cancelled"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Pending, Confirmed, or Cancelled."
            });
        }

        const ticket = await Ticket.findById(ticketId);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found."
            });
        }

        // A cancelled ticket cannot be reactivated.
        if (ticket.status === "Cancelled" && status !== "Cancelled") {
            return res.status(409).json({
                success: false,
                message: "A cancelled ticket cannot be reactivated."
            });
        }

        if (ticket.status === status) {
            return res.status(200).json({
                success: true,
                message: `Ticket is already ${status}.`,
                ticket
            });
        }

        ticket.status = status;
        await ticket.save();

        const updatedTicket = await Ticket.findById(ticketId)
            .populate("user", "firstName lastName email phoneNumbers")
            .populate("event", "title venue location eventDate")
            .populate("organization", "firstName lastName email");

        return res.status(200).json({
            success: true,
            message: `Ticket status updated to ${status}.`,
            ticket: updatedTicket
        });
    } catch (error: any) {
        console.error("Update ticket status error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update ticket status."
        });
    }
};
