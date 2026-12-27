
import express from "express";

import organizationMiddleware from "../middleware/organizationMiddleware.js";

import {
    getOrganizationDashboard
} from "../controllers/organizationController.js";

import {
    updateOrganizationProfile,
    updateOrganizationPassword
} from "../controllers/organizationAccountController.js";

import {
    getOrganizationEvents,
    getOrganizationEventById,
    createOrganizationEvent,
    updateOrganizationEvent,
    deleteOrganizationEvent
} from "../controllers/organizationEventController.js";

const router = express.Router();

// All organization routes require organization authentication
router.use(organizationMiddleware);

// Dashboard
router.get("/dashboard", getOrganizationDashboard);

// Organization profile and password
router.patch("/profile", updateOrganizationProfile);
router.patch("/password", updateOrganizationPassword);

// Organization event management
router.get("/events", getOrganizationEvents);
router.get("/events/:eventId", getOrganizationEventById);
router.post("/events", createOrganizationEvent);
router.patch("/events/:eventId", updateOrganizationEvent);
router.delete("/events/:eventId", deleteOrganizationEvent);

export default router;
