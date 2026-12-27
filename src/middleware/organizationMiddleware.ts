
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Organization from "../models/Organization.js";

export interface OrganizationRequest extends Request {
    organizationId?: string;
}

const organizationMiddleware = async (
    req: OrganizationRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please log in."
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET is missing.");
        }

        const decoded = jwt.verify(token, secret) as {
            organizationId?: string;
            role?: string;
        };

        if (
            decoded.role !== "organization" ||
            !decoded.organizationId
        ) {
            return res.status(403).json({
                success: false,
                message: "Organization access only."
            });
        }

        const organization = await Organization.findById(
            decoded.organizationId
        ).select("_id");

        if (!organization) {
            return res.status(401).json({
                success: false,
                message: "Organization account not found."
            });
        }

        req.organizationId = organization._id.toString();

        next();

    } catch (error) {
        console.error("Organization authentication error:", error);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired organization token."
        });
    }
};

export default organizationMiddleware;
