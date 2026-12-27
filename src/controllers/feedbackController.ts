
import { Response } from "express";
import mongoose from "mongoose";

import Feedback from "../models/Feedback.js";
import Ticket from "../models/Ticket.js";
import Event from "../models/Event.js";
import { AuthRequest } from "../middleware/authMiddleware.js";

// Check whether the event's calendar day has ended
// using Bangladesh time (UTC+6).
const hasEventEnded = (eventDate: Date): boolean => {
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });

    const parts = formatter.formatToParts(eventDate);

    const year = Number(parts.find(p => p.type === "year")?.value);
    const month = Number(parts.find(p => p.type === "month")?.value);
    const day = Number(parts.find(p => p.type === "day")?.value);

    // Midnight of the following day in Bangladesh, converted to UTC.
    const nextDayMidnightUTC =
        Date.UTC(year, month - 1, day + 1) - (6 * 60 * 60 * 1000);

    return Date.now() >= nextDayMidnightUTC;
};

// ================= SUBMIT FEEDBACK =================

export const submitFeedback = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const userId = req.userId;
        const { eventId, rating, comment } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5."
            });
        }

        if (
            typeof comment !== "string" ||
            comment.trim().length < 3 ||
            comment.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment must contain 3 to 1000 characters."
            });
        }

        // Find a confirmed ticket owned by this user.
        const ticket = await Ticket.findOne({
            user: userId,
            event: eventId,
            status: "Confirmed"
        });

        if (!ticket) {
            return res.status(403).json({
                success: false,
                message: "You must have a confirmed ticket for this event."
            });
        }

        // Verify that the event exists.
        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        // Feedback is available only after the event day ends.
        if (!hasEventEnded(event.eventDate)) {
            return res.status(403).json({
                success: false,
                message: "Feedback is available after the event has ended."
            });
        }

        // Check for existing feedback.
        const existingFeedback = await Feedback.findOne({
            user: userId,
            event: eventId
        });

        if (existingFeedback) {
            return res.status(409).json({
                success: false,
                message: "You have already submitted feedback for this event."
            });
        }

        // Organization comes from the actual purchased ticket.
        const feedback = await Feedback.create({
            user: userId,
            event: eventId,
            organization: ticket.organization,
            rating: numericRating,
            comment: comment.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Thank you! Your feedback has been submitted.",
            feedback
        });

    } catch (error: any) {
        // Handles duplicate submissions, including simultaneous requests.
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already submitted feedback for this event."
            });
        }

        console.error("Submit feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit feedback."
        });
    }
};

// ================= GET MY FEEDBACK =================

export const getMyFeedback = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        const feedbacks = await Feedback.find({
            user: req.userId
        })
            .select("event rating comment date")
            .sort({ date: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            feedbacks
        });

    } catch (error) {
        console.error("Get feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your feedback."
        });
    }
};
