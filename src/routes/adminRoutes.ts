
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

import {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent
} from "../controllers/adminEventController.js";

import adminMiddleware from "../middleware/adminMiddleware.js";
import {
    getAllTickets,
    getTicketById,
    updateTicketStatus
} from "../controllers/adminTicketController.js";
import {
    getAllFeedback,
    getFeedbackById,
    deleteFeedback
} from "../controllers/adminFeedbackController.js";


const router = express.Router();

// Admin login
router.post("/login", adminLogin);

// All routes below require admin authentication
router.use(adminMiddleware);

// Admin profile and dashboard
router.get("/me", getAdminProfile);
router.get("/dashboard", getAdminDashboard);

// User Management
router.get("/users", getAllUsers);
router.get("/users/:userId", getUserById);
router.patch("/users/:userId", updateUser);
router.delete("/users/:userId", deleteUser);

// Organization Management
router.get("/organizations", getAllOrganizations);
router.get("/organizations/:organizationId", getOrganizationById);
router.post("/organizations", createOrganization);
router.patch("/organizations/:organizationId", updateOrganization);
router.delete("/organizations/:organizationId", deleteOrganization);

// Event Management
router.get("/events", getAllEvents);
router.get("/events/:eventId", getEventById);
router.post("/events", createEvent);
router.patch("/events/:eventId", updateEvent);
router.delete("/events/:eventId", deleteEvent);

// Ticket Management
router.get("/tickets", getAllTickets);
router.get("/tickets/:ticketId", getTicketById);
router.patch("/tickets/:ticketId/status", updateTicketStatus);

// Feedback Management
router.get("/feedback", getAllFeedback);
router.get("/feedback/:feedbackId", getFeedbackById);
router.delete("/feedback/:feedbackId", deleteFeedback);

export default router;
