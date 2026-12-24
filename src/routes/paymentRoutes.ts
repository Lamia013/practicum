
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    initiatePayment,
    successPayment,
    failPayment,
    cancelPayment,
    paymentIPN
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/initiate", authMiddleware, initiatePayment);

// SSLCommerz callbacks
router.post("/success", (req, res, next) => {
    successPayment(req, res).catch(next);
});

router.post("/fail", (req, res, next) => {
    failPayment(req, res).catch(next);
});

router.post("/cancel", (req, res, next) => {
    cancelPayment(req, res).catch(next);
});

router.post("/ipn", (req, res, next) => {
    paymentIPN(req, res).catch(next);
});

export default router;
