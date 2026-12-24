import { Request, Response } from "express";
import Ticket from "../models/Ticket.js";

export const getSoldSeats = async (
    req: Request,
    res: Response
) => {
    try {
        const { eventId } = req.params;

        const tickets = await Ticket.find({
            event: eventId,
            status: "Confirmed"
        }).select("seat -_id");

        const soldSeats = tickets.map(ticket => ticket.seat);

        return res.status(200).json({
            success: true,
            soldSeats
        });

    } catch (error) {
        console.error("Get sold seats error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch sold seats."
        });
    }
};