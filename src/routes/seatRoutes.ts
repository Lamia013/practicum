import express from "express";
import { getSoldSeats } from "../controllers/seatController.js";

const router = express.Router();

router.get("/:eventId/seats", getSoldSeats);

export default router;