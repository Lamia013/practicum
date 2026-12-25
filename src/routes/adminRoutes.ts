
import express from "express";

import {
    adminLogin,
    getAdminProfile,
    getAdminDashboard
} from "../controllers/adminController.js";

import {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} from "../controllers/adminUserController.js";

import {
    getAllOrganizations,
    getOrganizationById,
    createOrganization,
    updateOrganization,
    deleteOrganization
} from "../controllers/adminOrganizationController.js";

import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Admin login does not require an existing admin token
router.post("/login", adminLogin);

// All routes below require admin authentication
router.use(adminMiddleware);

router.get("/me", getAdminProfile);
router.get("/dashboard", getAdminDashboard);

// User management
router.get("/users", getAllUsers);
router.get("/users/:userId", getUserById);
router.patch("/users/:userId", updateUser);
router.delete("/users/:userId", deleteUser);

// Organization management
router.get("/organizations", getAllOrganizations);
router.get("/organizations/:organizationId", getOrganizationById);
router.post("/organizations", createOrganization);
router.patch("/organizations/:organizationId", updateOrganization);
router.delete("/organizations/:organizationId", deleteOrganization);

export default router;
