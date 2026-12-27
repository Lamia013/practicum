
import { Response } from "express";
import bcrypt from "bcryptjs";

import Organization from "../models/Organization.js";
import { OrganizationRequest } from "../middleware/organizationMiddleware.js";

// ==========================================
// UPDATE ORGANIZATION PROFILE
// ==========================================

export const updateOrganizationProfile = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Invalid organization session."
            });
        }

        const {
            orgName,
            shortName,
            email,
            location,
            website,
            phoneNumbers
        } = req.body;

        // Validate required fields
        if (
            !orgName?.trim() ||
            !shortName?.trim() ||
            !email?.trim() ||
            !location?.city?.trim() ||
            !location?.road?.trim() ||
            !location?.zipCode?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required profile fields."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether another organization uses this email
        const existingOrganization = await Organization.findOne({
            email: normalizedEmail,
            _id: { $ne: organizationId }
        });

        if (existingOrganization) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered to another organization."
            });
        }

        // Validate phone numbers
        if (
            phoneNumbers !== undefined &&
            !Array.isArray(phoneNumbers)
        ) {
            return res.status(400).json({
                success: false,
                message: "Phone numbers must be provided as a list."
            });
        }

        const cleanedPhoneNumbers = Array.isArray(phoneNumbers)
            ? phoneNumbers
                .filter((phone: unknown) => typeof phone === "string")
                .map((phone: string) => phone.trim())
                .filter(Boolean)
            : [];

        const organization = await Organization.findById(organizationId);

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        organization.orgName = orgName.trim();
        organization.shortName = shortName.trim();
        organization.email = normalizedEmail;

        organization.location = {
            city: location.city.trim(),
            road: location.road.trim(),
            zipCode: location.zipCode.trim()
        };

        organization.website = website?.trim() || "";
        organization.phoneNumbers = cleanedPhoneNumbers;

        await organization.save();

        // Never return the password
        const updatedOrganization = await Organization.findById(
            organizationId
        )
            .select("-password")
            .lean();

        return res.status(200).json({
            success: true,
            message: "Organization profile updated successfully.",
            organization: updatedOrganization
        });

    } catch (error) {
        console.error("Organization profile update error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update organization profile."
        });
    }
};


// ==========================================
// UPDATE ORGANIZATION PASSWORD
// ==========================================

export const updateOrganizationPassword = async (
    req: OrganizationRequest,
    res: Response
) => {
    try {
        const organizationId = req.organizationId;
        const { newPassword } = req.body;

        if (!organizationId) {
            return res.status(401).json({
                success: false,
                message: "Invalid organization session."
            });
        }

        if (
            typeof newPassword !== "string" ||
            newPassword.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const organization = await Organization.findById(organizationId);

        if (!organization) {
            return res.status(404).json({
                success: false,
                message: "Organization not found."
            });
        }

        // Hash the new password before saving
        organization.password = await bcrypt.hash(newPassword, 10);

        await organization.save();

        return res.status(200).json({
            success: true,
            message: "Password updated successfully."
        });

    } catch (error) {
        console.error("Organization password update error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update password."
        });
    }
};
