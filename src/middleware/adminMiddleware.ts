
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export interface AdminRequest extends Request {
    adminId?: string;
}

const adminMiddleware = async (
    req: AdminRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Admin login required."
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET is missing.");
        }

        const decoded = jwt.verify(token, secret) as {
            adminId?: string;
            role?: string;
        };

        // Reject ordinary user tokens.
        if (!decoded.adminId || decoded.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access only."
            });
        }

        // Confirm that this admin account still exists.
        const admin = await Admin.findById(decoded.adminId).select("_id");

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Admin account not found."
            });
        }

        req.adminId = admin._id.toString();
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired admin token."
        });
    }
};

export default adminMiddleware;
