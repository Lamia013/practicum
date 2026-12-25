
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import Admin from "../models/Admin.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";
import Feedback from "../models/Feedback.js";

import { AdminRequest } from "../middleware/adminMiddleware.js";

// ==========================================
// ADMIN LOGIN
// POST /api/admin/login
// ==========================================

export const adminLogin = async (
    req: Request,
    res: Response
) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email and password."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const admin = await Admin.findOne({
            email: normalizedEmail
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        const token = jwt.sign(
            {
                adminId: admin._id.toString(),
                role: "admin"
            },
            secret,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Admin login successful.",
            token,
            admin: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                email: admin.email,
                phoneNumbers: admin.phoneNumbers
            }
        });

    } catch (error) {
        console.error("Admin login error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during admin login."
        });
    }
};


// ==========================================
// GET ADMIN PROFILE
// GET /api/admin/me
// ==========================================

export const getAdminProfile = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const admin = await Admin.findById(req.adminId)
            .select("-password");

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found."
            });
        }

        return res.status(200).json({
            success: true,
            admin
        });

    } catch (error) {
        console.error("Admin profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve admin profile."
        });
    }
};


// ==========================================
// DASHBOARD ANALYTICS
// GET /api/admin/dashboard
// ==========================================

export const getAdminDashboard = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const [
            totalUsers,
            totalOrganizations,
            totalEvents,
            totalTickets,
            totalFeedback,
            successfulPayments,
            recentPayments,
            upcomingEvents
        ] = await Promise.all([

            User.countDocuments(),

            Organization.countDocuments(),

            Event.countDocuments(),

            Ticket.countDocuments(),

            Feedback.countDocuments(),

            Payment.aggregate([
                {
                    $match: {
                        status: "SUCCESS"
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: "$amount"
                        },
                        totalPayments: {
                            $sum: 1
                        }
                    }
                }
            ]),

            Payment.find()
                .sort({ createdAt: -1 })
                .limit(5)
                .populate("user", "firstName lastName email")
                .populate("event", "title")
                .select("-valId"),

            Event.find({
                eventDate: { $gte: new Date() }
            })
                .sort({ eventDate: 1 })
                .limit(5)
                .populate("organization", "firstName lastName")
                .select("title eventDate venue location category")
        ]);

        const revenueData = successfulPayments[0] || {
            totalRevenue: 0,
            totalPayments: 0
        };

        return res.status(200).json({
            success: true,

            statistics: {
                totalUsers,
                totalOrganizations,
                totalEvents,
                totalTickets,
                totalFeedback,
                totalRevenue: revenueData.totalRevenue,
                successfulPayments: revenueData.totalPayments
            },

            recentPayments,

            upcomingEvents
        });

    } catch (error) {
        console.error("Admin dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load dashboard analytics."
        });
    }
};
