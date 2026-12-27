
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


// DASHBOARD ANALYTICS

export const getAdminDashboard = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const now = new Date();

        const requestedYear = Number(req.query.year);
        const requestedMonth = Number(req.query.month);

        const year =
            Number.isInteger(requestedYear) &&
            requestedYear >= 2000 &&
            requestedYear <= 2100
                ? requestedYear
                : now.getFullYear();

        const month =
            Number.isInteger(requestedMonth) &&
            requestedMonth >= 1 &&
            requestedMonth <= 12
                ? requestedMonth
                : now.getMonth() + 1;

        // Bangladesh is UTC+6.
        const TIMEZONE = "Asia/Dhaka";
        const BD_OFFSET_MS = 6 * 60 * 60 * 1000;

        // Convert Bangladesh calendar boundaries into UTC dates.
        const makeBDDate = (
            selectedYear: number,
            selectedMonth: number,
            day: number
        ) => {
            return new Date(
                Date.UTC(
                    selectedYear,
                    selectedMonth - 1,
                    day
                ) - BD_OFFSET_MS
            );
        };

        const yearStart = makeBDDate(year, 1, 1);
        const yearEnd = makeBDDate(year + 1, 1, 1);

        const monthStart = makeBDDate(year, month, 1);
        const monthEnd = makeBDDate(year, month + 1, 1);

        const daysInMonth = new Date(
            Date.UTC(year, month, 0)
        ).getUTCDate();

        const [
            totalUsers,
            totalOrganizations,
            totalEvents,
            totalTickets,
            totalFeedback,
            successfulPayments,
            yearlyAggregation,
            dailyAggregation,
            recentPayments,
            upcomingEvents
        ] = await Promise.all([

            User.countDocuments(),

            Organization.countDocuments(),

            Event.countDocuments(),

            Ticket.countDocuments(),

            Feedback.countDocuments(),

            // All-time successful revenue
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

            // Revenue grouped by month for selected year
            Payment.aggregate([
                {
                    $match: {
                        status: "SUCCESS",
                        date: {
                            $gte: yearStart,
                            $lt: yearEnd
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: "$date",
                                timezone: TIMEZONE
                            }
                        },
                        revenue: {
                            $sum: "$amount"
                        },
                        paymentCount: {
                            $sum: 1
                        }
                    }
                },
                {
                    $sort: {
                        _id: 1
                    }
                }
            ]),

            // Revenue grouped by day for selected month
            Payment.aggregate([
                {
                    $match: {
                        status: "SUCCESS",
                        date: {
                            $gte: monthStart,
                            $lt: monthEnd
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%d",
                                date: "$date",
                                timezone: TIMEZONE
                            }
                        },
                        revenue: {
                            $sum: "$amount"
                        },
                        paymentCount: {
                            $sum: 1
                        }
                    }
                },
                {
                    $sort: {
                        _id: 1
                    }
                }
            ]),

            // Latest payments
            Payment.find()
                .sort({ date: -1 })
                .limit(5)
                .populate("user", "firstName lastName email")
                .populate("event", "title")
                .select("-valId"),

            // Upcoming events
            Event.find({
                eventDate: {
                    $gte: now
                }
            })
                .sort({ eventDate: 1 })
                .limit(5)
                .populate("organization", "orgName shortName email")
                .select("title eventDate venue location category")
        ]);

        const revenueData = successfulPayments[0] || {
            totalRevenue: 0,
            totalPayments: 0
        };

        // Create all 12 months, including months with zero revenue.
        const yearlyRevenue = Array.from(
            { length: 12 },
            (_, index) => {
                const monthNumber = index + 1;

                const monthKey =
                    `${year}-${String(monthNumber).padStart(2, "0")}`;

                const found = yearlyAggregation.find(
                    (item: any) => item._id === monthKey
                );

                return {
                    monthKey,
                    monthLabel: new Date(
                        Date.UTC(year, index, 1)
                    ).toLocaleDateString("en-US", {
                        month: "short",
                        timeZone: "UTC"
                    }),
                    revenue: found?.revenue || 0,
                    paymentCount: found?.paymentCount || 0
                };
            }
        );

        // Create every day of the selected month.
        const dailyRevenue = Array.from(
            { length: daysInMonth },
            (_, index) => {
                const dayNumber = index + 1;

                const dayKey = String(dayNumber).padStart(2, "0");

                const found = dailyAggregation.find(
                    (item: any) => item._id === dayKey
                );

                return {
                    day: dayNumber,
                    label: String(dayNumber),
                    revenue: found?.revenue || 0,
                    paymentCount: found?.paymentCount || 0
                };
            }
        );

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

            revenueYear: year,
            revenueMonth: month,

            yearlyRevenue,
            dailyRevenue,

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

