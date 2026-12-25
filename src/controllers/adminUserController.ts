
import { Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import { AdminRequest } from "../middleware/adminMiddleware.js";

// ==========================================
// GET ALL USERS
// GET /api/admin/users
// ==========================================

export const getAllUsers = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const search = String(req.query.search || "").trim();

        const page = Math.max(
            1,
            Number.parseInt(String(req.query.page || "1"), 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(
                1,
                Number.parseInt(String(req.query.limit || "10"), 10) || 10
            )
        );

        const filter: Record<string, unknown> = {};

        if (search) {
            const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(safeSearch, "i");

            filter.$or = [
                { firstName: regex },
                { lastName: regex },
                { email: regex }
            ];
        }

        const [users, totalUsers] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            User.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            users,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalUsers / limit),
                totalUsers,
                limit
            }
        });

    } catch (error) {
        console.error("Get all users error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve users."
        });
    }
};


// ==========================================
// GET ONE USER
// GET /api/admin/users/:userId
// ==========================================

export const getUserById = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const userId = String(req.params.userId || "");

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const user = await User.findById(userId)
            .select("-password")
            .populate({
                path: "bookedTickets",
                populate: {
                    path: "event",
                    select: "title eventDate venue"
                }
            })
            .populate({
                path: "favoriteEvents",
                select: "title image eventDate"
            });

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
        console.error("Get user details error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve user details."
        });
    }
};


// ==========================================
// UPDATE USER
// PATCH /api/admin/users/:userId
// ==========================================

export const updateUser = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const userId = String(req.params.userId || "");
        const { firstName, lastName, email, phoneNumbers } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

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

        if (
            phoneNumbers !== undefined &&
            (
                !Array.isArray(phoneNumbers) ||
                !phoneNumbers.every(
                    (phone: unknown) => typeof phone === "string"
                )
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Phone numbers must be an array of strings."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingEmail = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: userId }
        });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "Another user already uses this email."
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                $set: {
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    email: normalizedEmail,
                    ...(phoneNumbers !== undefined && {
                        phoneNumbers: phoneNumbers.map(
                            (phone: string) => phone.trim()
                        )
                    })
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "User updated successfully.",
            user: updatedUser
        });

    } catch (error) {
        console.error("Update user error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update user."
        });
    }
};


// ==========================================
// DELETE USER
// DELETE /api/admin/users/:userId
// ==========================================

export const deleteUser = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const userId = String(req.params.userId || "");

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const deletedUser = await User.findByIdAndDelete(userId);

        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "User deleted successfully."
        });

    } catch (error) {
        console.error("Delete user error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete user."
        });
    }
};
