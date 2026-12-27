
import { Request, Response } from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import Organization from "../models/Organization.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";
import Feedback from "../models/Feedback.js";

import { AdminRequest } from "../middleware/adminMiddleware.js";

// ==========================================
// GET ALL ORGANIZATIONS
// ==========================================

export const getAllOrganizations = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const search = String(req.query.search || "").trim();

        const page = Math.max(
            1,
            parseInt(String(req.query.page || "1"), 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(
                1,
                parseInt(String(req.query.limit || "10"), 10) || 10
            )
        );

        const filter: Record<string, unknown> = {};

        if (search) {
            const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(safeSearch, "i");

            filter.$or = [
                { orgName: regex },
                { shortName: regex },
                { email: regex },
                { "location.city": regex }
            ];
        }

        const [organizations, totalOrganizations] = await Promise.all([
            Organization.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            Organization.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            organizations,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalOrganizations / limit),
                totalOrganizations,
                limit
            }
        });

    } catch (error) {
        console.error("Get organizations error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve organizations."
        });
    }
};

// ==========================================
// GET ONE ORGANIZATION
// ==========================================

export const getOrganizationById = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const organizationId = String(req.params.organizationId || "");

        if (!mongoose.Types.ObjectId.isValid(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid organization ID."
            });
        }

        const organization = await Organization.findById(organizationId)
            .select("-password")
            .lean();

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        const [events, tickets, payments, feedback] = await Promise.all([
            Event.countDocuments({ organization: organizationId }),
            Ticket.countDocuments({ organization: organizationId }),
            Payment.countDocuments({ organization: organizationId }),
            Feedback.countDocuments({ organization: organizationId })
        ]);

        return res.status(200).json({
            success: true,
            organization,
            activity: {
                events,
                tickets,
                payments,
                feedback
            }
        });

    } catch (error) {
        console.error("Get organization error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve organization."
        });
    }
};

// ==========================================
// CREATE ORGANIZATION
// ==========================================

export const createOrganization = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const {
            orgName,
            shortName,
            email,
            password,
            phoneNumbers,
            location,
            website
        } = req.body;

        if (
            typeof orgName !== "string" ||
            !orgName.trim() ||
            typeof shortName !== "string" ||
            !shortName.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Organization name, short name, email, and a password of at least 8 characters are required."
            });
        }

        if (
            !location ||
            typeof location.city !== "string" ||
            !location.city.trim() ||
            typeof location.road !== "string" ||
            !location.road.trim() ||
            typeof location.zipCode !== "string" ||
            !location.zipCode.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "City, road, and ZIP code are required."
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
                message: "Phone numbers must be provided as a list of strings."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingOrganization = await Organization.findOne({
            email: normalizedEmail
        });

        if (existingOrganization) {
            return res.status(409).json({
                success: false,
                message: "An organization with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const organization = await Organization.create({
            orgName: orgName.trim(),
            shortName: shortName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phoneNumbers: phoneNumbers || [],
            location: {
                city: location.city.trim(),
                road: location.road.trim(),
                zipCode: location.zipCode.trim()
            },
            website: typeof website === "string" ? website.trim() : ""
        });

        const safeOrganization = await Organization.findById(
            organization._id
        )
            .select("-password")
            .lean();

        return res.status(201).json({
            success: true,
            message: "Organization created successfully.",
            organization: safeOrganization
        });

    } catch (error) {
        console.error("Create organization error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create organization."
        });
    }
};

// ==========================================
// UPDATE ORGANIZATION
// ==========================================

export const updateOrganization = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const organizationId = String(req.params.organizationId || "");

        if (!mongoose.Types.ObjectId.isValid(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid organization ID."
            });
        }

        const {
            orgName,
            shortName,
            email,
            phoneNumbers,
            location,
            website,
            password
        } = req.body;

        const organization = await Organization.findById(organizationId);

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        const updates: Record<string, unknown> = {};

        if (orgName !== undefined) {
            if (typeof orgName !== "string" || !orgName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Organization name cannot be empty."
                });
            }

            updates.orgName = orgName.trim();
        }

        if (shortName !== undefined) {
            if (typeof shortName !== "string" || !shortName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Short name cannot be empty."
                });
            }

            updates.shortName = shortName.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "A valid email is required."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const duplicateEmail = await Organization.findOne({
                email: normalizedEmail,
                _id: { $ne: organizationId }
            });

            if (duplicateEmail) {
                return res.status(409).json({
                    success: false,
                    message: "Another organization already uses this email."
                });
            }

            updates.email = normalizedEmail;
        }

        if (phoneNumbers !== undefined) {
            if (
                !Array.isArray(phoneNumbers) ||
                !phoneNumbers.every(
                    (phone: unknown) => typeof phone === "string"
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Phone numbers must be provided as a list of strings."
                });
            }

            updates.phoneNumbers = phoneNumbers;
        }

        if (location !== undefined) {
            if (
                !location ||
                typeof location.city !== "string" ||
                !location.city.trim() ||
                typeof location.road !== "string" ||
                !location.road.trim() ||
                typeof location.zipCode !== "string" ||
                !location.zipCode.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "City, road, and ZIP code are all required."
                });
            }

            updates.location = {
                city: location.city.trim(),
                road: location.road.trim(),
                zipCode: location.zipCode.trim()
            };
        }

        if (website !== undefined) {
            if (typeof website !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Website must be text."
                });
            }

            updates.website = website.trim();
        }

        if (password !== undefined && password !== "") {
            if (typeof password !== "string" || password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "A new password must contain at least 8 characters."
                });
            }

            updates.password = await bcrypt.hash(password, 10);
        }

        const updatedOrganization = await Organization.findByIdAndUpdate(
            organizationId,
            { $set: updates },
            { new: true, runValidators: true }
        )
            .select("-password")
            .lean();

        return res.status(200).json({
            success: true,
            message: "Organization updated successfully.",
            organization: updatedOrganization
        });

    } catch (error) {
        console.error("Update organization error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update organization."
        });
    }
};

// ==========================================
// DELETE ORGANIZATION
// ==========================================

export const deleteOrganization = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        const organizationId = String(req.params.organizationId || "");

        if (!mongoose.Types.ObjectId.isValid(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid organization ID."
            });
        }

        const organization = await Organization.findById(organizationId);

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        const [events, tickets, payments, feedback] = await Promise.all([
            Event.countDocuments({ organization: organizationId }),
            Ticket.countDocuments({ organization: organizationId }),
            Payment.countDocuments({ organization: organizationId }),
            Feedback.countDocuments({ organization: organizationId })
        ]);

        if (events > 0 || tickets > 0 || payments > 0 || feedback > 0) {
            return res.status(409).json({
                success: false,
                message: "This organization cannot be deleted because it has linked events or transaction history. Keep the record to preserve existing data.",
                activity: {
                    events,
                    tickets,
                    payments,
                    feedback
                }
            });
        }

        await Organization.findByIdAndDelete(organizationId);

        return res.status(200).json({
            success: true,
            message: "Organization deleted successfully."
        });

    } catch (error) {
        console.error("Delete organization error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete organization."
        });
    }
};
