
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    submitFeedback,
    getMyFeedback
} from "../controllers/feedbackController.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", submitFeedback);
router.get("/my", getMyFeedback);

export default router;
