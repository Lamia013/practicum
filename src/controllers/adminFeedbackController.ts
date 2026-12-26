
import mongoose from "mongoose";
import type { Response } from "express";

import Feedback from "../models/Feedback.js";
import User from "../models/User.js";
import Event from "../models/Event.js";

import type { AdminRequest } from "../middleware/adminMiddleware.js";

const escapeRegex = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/feedback
export const getAllFeedback = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const search = String(req.query.search || "").trim();
        const ratingValue = String(req.query.rating || "").trim();

        const filter: Record<string, any> = {};

        if (ratingValue) {
            const rating = Number(ratingValue);

            if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: "Rating filter must be between 1 and 5."
                });
            }

            filter.rating = rating;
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
                        { venue: regex }
                    ]
                }).select("_id").lean()
            ]);

            const searchConditions: Record<string, any>[] = [
                { comment: regex }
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

        const [feedback, total] = await Promise.all([
            Feedback.find(filter)
                .populate("user", "firstName lastName email")
                .populate("event", "title venue eventDate")
                .populate("organization", "firstName lastName email")
                .sort({ date: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Feedback.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            feedback,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Get all feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve feedback."
        });
    }
};

// GET /api/admin/feedback/:feedbackId
export const getFeedbackById = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const feedbackId = String(req.params.feedbackId || "");

        if (!mongoose.isValidObjectId(feedbackId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid feedback ID."
            });
        }

        const feedback = await Feedback.findById(feedbackId)
            .populate("user", "firstName lastName email phoneNumbers")
            .populate("event", "title venue location eventDate")
            .populate("organization", "firstName lastName email");

        if (!feedback) {
            return res.status(404).json({
                success: false,
                message: "Feedback not found."
            });
        }

        return res.status(200).json({
            success: true,
            feedback
        });
    } catch (error) {
        console.error("Get feedback details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve feedback details."
        });
    }
};

// DELETE /api/admin/feedback/:feedbackId
export const deleteFeedback = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const feedbackId = String(req.params.feedbackId || "");

        if (!mongoose.isValidObjectId(feedbackId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid feedback ID."
            });
        }

        const feedback = await Feedback.findById(feedbackId);

        if (!feedback) {
            return res.status(404).json({
                success: false,
                message: "Feedback not found."
            });
        }

        await Feedback.findByIdAndDelete(feedbackId);

        return res.status(200).json({
            success: true,
            message: "Feedback removed successfully."
        });
    } catch (error) {
        console.error("Delete feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to remove feedback."
        });
    }
};
