import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    initiatePayment,
    successPayment,
    failPayment,
    cancelPayment,
    paymentIPN,
    getPaymentTickets,
    testSuccessfulPayment
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/initiate", authMiddleware, initiatePayment);