import express from "express";
import {
    getProfile,
    getProfileSummary,
    getMyTickets,
    getMyPayments,
    updateProfile,
    getMyFavorites,
    toggleFavorite,
    changePassword
} from "../controllers/profileController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes below require login
router.use(authMiddleware);

// Get profile information
router.get("/", getProfile);

// Get dashboard summary
router.get("/summary", getProfileSummary);

// Get purchased tickets
router.get("/tickets", getMyTickets);

// Get payment history
router.get("/payments", getMyPayments);

// Update profile information
router.patch("/", updateProfile);

// Favourites
router.get("/favorites", getMyFavorites);
router.post("/favorites/:eventId", toggleFavorite);
router.patch("/change-password", changePassword);

export default router;
