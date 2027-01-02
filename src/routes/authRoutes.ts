//authController
import express, {
    type Request,
    type Response
} from "express";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User, {
    EVENT_CATEGORIES
} from "../models/User.js";

import Admin from "../models/Admin.js";
import Organization from "../models/Organization.js";

const router = express.Router();

// ================= JWT SECRET =================

const getJWTSecret = (): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is missing from .env");
    }

    return secret;
};

// ================= VALIDATE INTERESTS =================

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

// ==========================================
// FIND ACCOUNTS BY EMAIL
// ==========================================

const findAccountsByEmail = async (email: string) => {
    const [
        admin,
        user,
        organization
    ] = await Promise.all([
        Admin.findOne({ email }),
        User.findOne({ email }),
        Organization.findOne({ email })
    ]);

    return {
        admin,
        user,
        organization
    };
};

// ==========================================
// UNIFIED LOGIN
// POST /api/auth/login
// ==========================================

router.post(
    "/login",
    async (req: Request, res: Response) => {
        try {
            const {
                email,
                password
            } = req.body;

            if (
                typeof email !== "string" ||
                !email.trim() ||
                typeof password !== "string" ||
                !password
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter your email and password."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const {
                admin,
                user,
                organization
            } = await findAccountsByEmail(normalizedEmail);

            const accounts = [
                admin && {
                    account: admin,
                    role: "admin" as const
                },
                user && {
                    account: user,
                    role: "user" as const
                },
                organization && {
                    account: organization,
                    role: "organization" as const
                }
            ].filter(Boolean);

            if (accounts.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            if (accounts.length > 1) {
                return res.status(409).json({
                    success: false,
                    message: "This email is associated with multiple account types. Please contact the administrator."
                });
            }

            const selected = accounts[0];

            if (!selected) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            const {
                account,
                role
            } = selected;

            const isMatch = await bcrypt.compare(
                password,
                account.password
            );

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            const secret = getJWTSecret();

            let token: string;

            let accountData: Record<string, unknown>;

            // ================= ADMIN LOGIN =================

            if (role === "admin") {
                token = jwt.sign(
                    {
                        adminId: account._id.toString(),
                        role: "admin"
                    },
                    secret,
                    {
                        expiresIn: "1d"
                    }
                );

                accountData = {
                    id: account._id,
                    firstName: account.firstName,
                    lastName: account.lastName,
                    email: account.email,
                    phoneNumbers: account.phoneNumbers
                };
            }

            // ================= USER LOGIN =================

            else if (role === "user") {
                token = jwt.sign(
                    {
                        userId: account._id.toString()
                    },
                    secret,
                    {
                        expiresIn: "1d"
                    }
                );

                accountData = {
                    id: account._id,
                    firstName: account.firstName,
                    lastName: account.lastName,
                    name: `${account.firstName} ${account.lastName}`,
                    email: account.email,
                    phoneNumbers: account.phoneNumbers,
                    interests: account.interests || []
                };
            }

            // ================= ORGANIZATION LOGIN =================

            else {
                token = jwt.sign(
                    {
                        organizationId: account._id.toString(),
                        role: "organization"
                    },
                    secret,
                    {
                        expiresIn: "1d"
                    }
                );

                accountData = {
                    id: account._id,
                    orgName: account.orgName,
                    shortName: account.shortName,
                    email: account.email,
                    location: account.location,
                    website: account.website,
                    phoneNumbers: account.phoneNumbers
                };
            }

            return res.status(200).json({
                success: true,
                message: "Login successful.",
                token,
                role,
                account: accountData
            });

        } catch (error) {
            console.error("Unified login error:", error);

            return res.status(500).json({
                success: false,
                message: "Something went wrong during login."
            });
        }
    }
);

// ==========================================
// USER REGISTRATION
// POST /api/auth/register
// ==========================================

router.post(
    "/register",
    async (req: Request, res: Response) => {
        try {
            const {
                firstName,
                lastName,
                email,
                password
            } = req.body;

            const rawInterests: unknown = req.body.interests;

            if (
                typeof firstName !== "string" ||
                !firstName.trim() ||
                typeof lastName !== "string" ||
                !lastName.trim() ||
                typeof email !== "string" ||
                !email.trim() ||
                typeof password !== "string" ||
                !password
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill in all required fields."
                });
            }

            if (password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "Password must be at least 8 characters."
                });
            }

            // Interests are optional during registration
            let interests: string[] = [];

            if (rawInterests !== undefined) {
                if (!isValidInterests(rawInterests)) {
                    return res.status(400).json({
                        success: false,
                        message: "Please select valid event interests."
                    });
                }

                interests = [...new Set(rawInterests)];
            }

            const normalizedEmail = email.trim().toLowerCase();

            const existing = await findAccountsByEmail(
                normalizedEmail
            );

            if (
                existing.admin ||
                existing.user ||
                existing.organization
            ) {
                return res.status(409).json({
                    success: false,
                    message: "This email address is already registered."
                });
            }

            const hashedPassword = await bcrypt.hash(
                password,
                10
            );

            // Using new User() and save() avoids the
            // Mongoose User.create() inference issue.
            const newUser = new User({
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                interests
            });

            await newUser.save();

            return res.status(201).json({
                success: true,
                message: "Registration successful!",
                user: {
                    id: newUser._id,
                    firstName: newUser.firstName,
                    lastName: newUser.lastName,
                    email: newUser.email,
                    interests: newUser.interests
                }
            });

        } catch (error) {
            console.error("User registration error:", error);

            return res.status(500).json({
                success: false,
                message: "Something went wrong during registration."
            });
        }
    }
);

// ==========================================
// PUBLIC ORGANIZATION REGISTRATION
// POST /api/auth/organization/register
// ==========================================

router.post(
    "/organization/register",
    async (req: Request, res: Response) => {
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

            const normalizedEmail = email.trim().toLowerCase();

            const existing = await findAccountsByEmail(
                normalizedEmail
            );

            if (
                existing.admin ||
                existing.user ||
                existing.organization
            ) {
                return res.status(409).json({
                    success: false,
                    message: "This email address is already registered."
                });
            }

            const hashedPassword = await bcrypt.hash(
                password,
                10
            );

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
                website:
                    typeof website === "string"
                        ? website.trim()
                        : ""
            });

            return res.status(201).json({
                success: true,
                message: "Organization registration successful!",
                organization: {
                    id: organization._id,
                    orgName: organization.orgName,
                    shortName: organization.shortName,
                    email: organization.email
                }
            });

        } catch (error) {
            console.error(
                "Organization registration error:",
                error
            );

            return res.status(500).json({
                success: false,
                message: "Something went wrong during organization registration."
            });
        }
    }
);

export default router;