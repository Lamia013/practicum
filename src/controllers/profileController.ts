
import { Response } from "express";
import mongoose from "mongoose";

import User from "../models/User";
import Ticket from "../models/Ticket";
import Payment from "../models/Payment";

import { AuthRequest } from "../middleware/authMiddleware";


// ================= GET PROFILE =================

export const getProfile = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const user = await User.findById(req.userId)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve profile."
        });
    }
};


// ================= PROFILE SUMMARY =================

export const getProfileSummary = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            summary: {
                favoriteEvents: user.favoriteEvents.length,
                bookedTickets: user.bookedTickets.length
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve profile summary."
        });
    }
};


// ================= MY TICKETS =================

export const getMyTickets = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const user = await User.findById(req.userId)
            .populate("bookedTickets");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            tickets: user.bookedTickets
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve tickets."
        });
    }
};


// ================= MY PAYMENTS =================

export const getMyPayments = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const payments = await Payment.find({
            user: new mongoose.Types.ObjectId(req.userId)
        });

        return res.status(200).json({
            success: true,
            payments
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve payments."
        });
    }
};


// ================= UPDATE PROFILE =================

export const updateProfile = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const { firstName, lastName, phoneNumbers } = req.body;

        const user = await User.findByIdAndUpdate(
            req.userId,
            {
                firstName,
                lastName,
                phoneNumbers
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update profile."
        });
    }
};
