
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    initiatePayment,
    successPayment,
    failPayment,
    cancelPayment,
    paymentIPN,
    getPaymentTickets
} from "../controllers/paymentController.js";

const router = express.Router();

// Start payment (requires login)
router.post("/initiate", authMiddleware, initiatePayment);

// SSLCommerz callbacks (do NOT require login)
router.post("/success", (req, res) => {
    return successPayment(req, res);
});

router.post("/fail", failPayment);

router.post("/cancel", cancelPayment);

// SSLCommerz server-to-server notification
router.post("/ipn", paymentIPN);

// Retrieve tickets for a successful payment (requires login)
router.get("/:tranId/tickets", authMiddleware, getPaymentTickets);

export default router;
