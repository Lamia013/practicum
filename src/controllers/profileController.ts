import bcrypt from "bcryptjs";
import { Response } from "express";
import mongoose from "mongoose";

import User, { EVENT_CATEGORIES } from "../models/User.js";
import Payment from "../models/Payment.js";

import { AuthRequest } from "../middleware/authMiddleware.js";

// ================= HELPER: VALIDATE INTERESTS =================

const isValidInterests = (
    value: unknown
): value is string[] => {
    return (
        Array.isArray(value) &&
        value.every(
            (interest): interest is string =>
                typeof interest === "string" &&
                EVENT_CATEGORIES.includes(
                    interest as typeof EVENT_CATEGORIES[number]
                )
        )
    );
};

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
        console.error("Get profile error:", error);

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
        console.error("Profile summary error:", error);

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
            .populate({
                path: "bookedTickets",
                populate: {
                    path: "event",
                    select: "title image eventDate venue location"
                }
            });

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
        console.error("Get tickets error:", error);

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
        console.error("Get payments error:", error);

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
        const {
            firstName,
            lastName,
            email
        } = req.body;

        const phoneNumbers: unknown = req.body.phoneNumbers;
        const interests: unknown = req.body.interests;

        // Validate required information
        if (
            typeof firstName !== "string" ||
            !firstName.trim() ||
            typeof lastName !== "string" ||
            !lastName.trim() ||
            typeof email !== "string" ||
            !email.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "First name, last name, and email are required."
            });
        }

        // Validate phone numbers
        if (
            phoneNumbers !== undefined &&
            (
                !Array.isArray(phoneNumbers) ||
                !phoneNumbers.every(
                    (phone: unknown) =>
                        typeof phone === "string"
                )
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone numbers."
            });
        }

        // Validate interests
        if (
            interests !== undefined &&
            !isValidInterests(interests)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select valid event interests."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check duplicate email
        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.userId }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email address is already in use."
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Update basic information
        user.firstName = firstName.trim();
        user.lastName = lastName.trim();
        user.email = normalizedEmail;

        // Update phone numbers only when supplied
        if (phoneNumbers !== undefined) {
            user.phoneNumbers = (phoneNumbers as string[])
                .map(phone => phone.trim())
                .filter(Boolean);
        }

        // Update interests only when supplied
        if (interests !== undefined) {
            user.interests = [...new Set(interests)];
        }

        await user.save();

        const updatedUser = await User.findById(req.userId)
            .select("-password");

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: updatedUser
        });

    } catch (error) {
        console.error("Profile update error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update profile."
        });
    }
};

// ================= GET MY FAVORITE EVENTS =================

export const getMyFavorites = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const user = await User.findById(req.userId)
            .populate({
                path: "favoriteEvents",
                select: "title image ticketTypes eventDate venue location"
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            favorites: user.favoriteEvents
        });

    } catch (error) {
        console.error("Get favorites error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve favorite events."
        });
    }
};

// ================= TOGGLE FAVORITE EVENT =================

export const toggleFavorite = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const eventId = req.params.eventId;

        if (
            typeof eventId !== "string" ||
            !mongoose.Types.ObjectId.isValid(eventId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const alreadyFavorite = user.favoriteEvents.some(
            id => id.toString() === eventId
        );

        if (alreadyFavorite) {
            user.favoriteEvents = user.favoriteEvents.filter(
                id => id.toString() !== eventId
            );
        } else {
            user.favoriteEvents.push(
                new mongoose.Types.ObjectId(eventId)
            );
        }

        await user.save();

        return res.status(200).json({
            success: true,
            isFavorite: !alreadyFavorite,
            message: alreadyFavorite
                ? "Event removed from favourites."
                : "Event added to favourites.",
            favoriteEvents: user.favoriteEvents
        });

    } catch (error) {
        console.error("Toggle favorite error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update favourite."
        });
    }
};

// ================= CHANGE PASSWORD =================

export const changePassword = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const {
            currentPassword,
            newPassword
        } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            !newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters long."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "Your new password must be different from your current password."
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const isCurrentPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isCurrentPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Your current password is incorrect."
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully."
        });

    } catch (error) {
        console.error("Change password error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not change your password. Please try again."
        });
    }
};