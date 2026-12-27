
import { Response } from "express";
import mongoose from "mongoose";

import Organization from "../models/Organization.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";
import Feedback from "../models/Feedback.js";

import {
    OrganizationRequest
} from "../middleware/organizationMiddleware.js";

export const getOrganizationDashboard = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;

        if (
            !organizationId ||
            !mongoose.Types.ObjectId.isValid(organizationId)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid organization session."
            });
        }

        const organizationObjectId =
            new mongoose.Types.ObjectId(organizationId);

        const organization = await Organization.findById(
            organizationObjectId
        )
            .select("-password")
            .lean();

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        const now = new Date();

        // Six-month analytics period
        const startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 5,
            1
        );

        const [
            totalEvents,
            upcomingEvents,
            ticketsSold,
            totalRevenue,
            feedbackCount,
            recentBookings,
            upcomingEventList,
            recentFeedback,
            monthlyRevenue,
            monthlyTickets
        ] = await Promise.all([

            // Total events
            Event.countDocuments({
                organization: organizationObjectId
            }),

            // Upcoming events
            Event.countDocuments({
                organization: organizationObjectId,
                eventDate: { $gte: now }
            }),

            // Confirmed tickets sold
            Ticket.countDocuments({
                organization: organizationObjectId,
                status: "Confirmed"
            }),

            // Successful revenue only
            Payment.aggregate([
                {
                    $match: {
                        organization: organizationObjectId,
                        status: "SUCCESS"
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ]),

            // Total feedback
            Feedback.countDocuments({
                organization: organizationObjectId
            }),

            // Recent bookings
            Ticket.find({
                organization: organizationObjectId
            })
                .populate("user", "firstName lastName email")
                .populate("event", "title eventDate")
                .sort({ date: -1 })
                .limit(5)
                .lean(),

            // Upcoming event list
            Event.find({
                organization: organizationObjectId,
                eventDate: { $gte: now }
            })
                .sort({ eventDate: 1 })
                .limit(5)
                .select("title image eventDate venue location ticketTypes")
                .lean(),

            // Recent customer feedback
            Feedback.find({
                organization: organizationObjectId
            })
                .populate("user", "firstName lastName")
                .populate("event", "title")
                .sort({ date: -1 })
                .limit(5)
                .lean(),

            // Monthly successful revenue
            Payment.aggregate([
                {
                    $match: {
                        organization: organizationObjectId,
                        status: "SUCCESS",
                        date: { $gte: startDate, $lte: now }
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: "$date" },
                            month: { $month: "$date" }
                        },
                        revenue: { $sum: "$amount" }
                    }
                },
                {
                    $sort: {
                        "_id.year": 1,
                        "_id.month": 1
                    }
                }
            ]),

            // Monthly confirmed ticket sales
            Ticket.aggregate([
                {
                    $match: {
                        organization: organizationObjectId,
                        status: "Confirmed",
                        date: { $gte: startDate, $lte: now }
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: "$date" },
                            month: { $month: "$date" }
                        },
                        tickets: { $sum: 1 }
                    }
                },
                {
                    $sort: {
                        "_id.year": 1,
                        "_id.month": 1
                    }
                }
            ])
        ]);

        // Prepare six months, including months with zero sales
        const monthlyStats = [];

        for (let i = 0; i < 6; i++) {
            const monthDate = new Date(
                now.getFullYear(),
                now.getMonth() - 5 + i,
                1
            );

            const year = monthDate.getFullYear();
            const month = monthDate.getMonth() + 1;

            const revenueData = monthlyRevenue.find(
                (item: any) =>
                    item._id.year === year &&
                    item._id.month === month
            );

            const ticketData = monthlyTickets.find(
                (item: any) =>
                    item._id.year === year &&
                    item._id.month === month
            );

            monthlyStats.push({
                month: monthDate.toLocaleString("en-US", {
                    month: "short"
                }),
                year,
                revenue: revenueData?.revenue || 0,
                tickets: ticketData?.tickets || 0
            });
        }

        return res.status(200).json({
            success: true,

            organization,

            statistics: {
                totalEvents,
                upcomingEvents,
                ticketsSold,
                totalRevenue: totalRevenue[0]?.total || 0,
                feedbackCount
            },

            monthlyStats,

            recentBookings,

            upcomingEventList,

            recentFeedback
        });

    } catch (error) {
        console.error(
            "Organization dashboard error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to load organization dashboard."
        });
    }
};
