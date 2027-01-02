
import type { Request as ExpressRequest, Response } from "express";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import type { AuthRequest } from "../middleware/authMiddleware.js";

import Event from "../models/Event.js";
import User from "../models/User.js";
import Ticket from "../models/Ticket.js";
import Payment from "../models/Payment.js";

import {
    createSSLCommerzSession,
    validateSSLCommerzPayment
} from "../services/sslcommerzService.js";


// Start SSLCommerz checkout
export const initiatePayment = async (
    req: AuthRequest,
    res: Response
) => {
    let paymentId: mongoose.Types.ObjectId | undefined;

    try {
        const userId = req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        const { eventId, ticketType, seats = [], quantity } = req.body;

        if (!eventId || !ticketType || !Array.isArray(seats)) {
            return res.status(400).json({
                success: false,
                message: "Event and ticket type are required."
            });
        }

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        // Normalize and validate selected seats
        const selectedSeats = seats.map((seat: unknown) =>
            String(seat).trim().toUpperCase()
        );

        const validSeats = selectedSeats.every((seat: string) =>
            /^[A-G][1-8]$/.test(seat)
        );

        if (
            !validSeats ||
            new Set(selectedSeats).size !== selectedSeats.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or duplicate seat selection."
            });
        }

        // Assigned seating: quantity must match selected seats.
        // General admission: quantity is provided separately.
        const ticketQuantity =
            selectedSeats.length > 0
                ? selectedSeats.length
                : Number(quantity);

        if (
            !Number.isInteger(ticketQuantity) ||
            ticketQuantity < 1 ||
            ticketQuantity > 10
        ) {
            return res.status(400).json({
                success: false,
                message: "Ticket quantity must be between 1 and 10."
            });
        }

        if (
            selectedSeats.length > 0 &&
            quantity !== undefined &&
            Number(quantity) !== selectedSeats.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Ticket quantity must match the number of selected seats."
            });
        }

        // Get logged-in customer
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const phone = user.phoneNumbers?.[0];

        if (!phone) {
            return res.status(400).json({
                success: false,
                message: "Please add a phone number to your profile before purchasing tickets."
            });
        }

        // Get event
        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        const now = new Date();

        if (new Date(event.eventDate) <= now) {
            return res.status(400).json({
                success: false,
                message: "This event is no longer available."
            });
        }

        // Get actual ticket price from database
        const selectedTicket = event.ticketTypes.find(
            (ticket) => ticket.name === ticketType
        );

        if (!selectedTicket) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket type."
            });
        }

        // Expire old initiated payment holds
        await Payment.updateMany(
            {
                event: event._id,
                status: "Initiated",
                expiresAt: { $lte: now }
            },
            {
                $set: { status: "EXPIRED" }
            }
        );

        // Count confirmed tickets
        const soldCount = await Ticket.countDocuments({
            event: event._id,
            ticketType: selectedTicket.name,
            status: "Confirmed"
        });

        // Count active reservations using quantity
        const reservedPayments = await Payment.aggregate([
            {
                $match: {
                    event: event._id,
                    ticketType: selectedTicket.name,
                    $or: [
                        { status: "REVIEW" },
                        {
                            status: "Initiated",
                            expiresAt: { $gt: now }
                        }
                    ]
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$quantity" }
                }
            }
        ]);

        const reservedCount = reservedPayments[0]?.total || 0;

        if (
            soldCount + reservedCount + ticketQuantity >
            selectedTicket.quantity
        ) {
            return res.status(400).json({
                success: false,
                message: "Not enough tickets available."
            });
        }

        // Check already confirmed seats
        if (selectedSeats.length > 0) {
            const soldSeats = await Ticket.find({
                event: event._id,
                seat: { $in: selectedSeats },
                status: "Confirmed"
            }).select("seat");

            if (soldSeats.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "One or more selected seats are already sold."
                });
            }

            // Check seats reserved by other active payments
            const reservedSeatPayments = await Payment.find({
                event: event._id,
                seats: { $in: selectedSeats },
                $or: [
                    { status: "REVIEW" },
                    {
                        status: "Initiated",
                        expiresAt: { $gt: now }
                    }
                ]
            }).select("seats");

            const reservedSeats = new Set(
                reservedSeatPayments.flatMap(
                    (payment) => payment.seats
                )
            );

            const unavailableSeats = selectedSeats.filter(
                (seat: string) => reservedSeats.has(seat)
            );

            if (unavailableSeats.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: `These seats are currently reserved: ${unavailableSeats.join(", ")}.`
                });
            }
        }

        // Calculate seat surcharge
        const seatSurcharge = selectedSeats.reduce(
            (total: number, seat: string) => {
                const row = seat[0];

                return total + ("ABCD".includes(row) ? 400 : 300);
            },
            0
        );

        // Never trust prices sent by the frontend
        const ticketPrice = selectedTicket.price;
        const ticketTotal = ticketPrice * ticketQuantity;
        const amount = ticketTotal + seatSurcharge;

        if (amount < 10) {
            return res.status(400).json({
                success: false,
                message: "The minimum payment amount is ৳10."
            });
        }

        const backendUrl = process.env.BACKEND_URL;
        const frontendUrl = process.env.FRONTEND_URL;

        if (!backendUrl || !frontendUrl) {
            return res.status(500).json({
                success: false,
                message: "Frontend or backend URL is missing."
            });
        }

        const tranId = `SG-${randomUUID()}`;

        // Create temporary payment record and reservation
        const payment = await Payment.create({
            user: user._id,
            event: event._id,
            organization: event.organization,
            tickets: [],
            ticketType: selectedTicket.name,
            seats: selectedSeats,
            quantity: ticketQuantity,
            ticketPrice,
            ticketTotal,
            seatSurcharge,
            amount,
            method: "SSLCommerz",
            status: "Initiated",
            tranId,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000)
        });

        paymentId = payment._id;

        // Create SSLCommerz checkout session
        let gatewaySession;

        try {
            gatewaySession = await createSSLCommerzSession({
                total_amount: amount.toFixed(2),
                currency: "BDT",
                tran_id: tranId,

                success_url: `${backendUrl}/api/payments/success`,
                fail_url: `${backendUrl}/api/payments/fail`,
                cancel_url: `${backendUrl}/api/payments/cancel`,
                ipn_url: `${backendUrl}/api/payments/ipn`,

                cus_name: `${user.firstName} ${user.lastName}`,
                cus_email: user.email,
                cus_phone: phone,

                cus_add1: "Not provided",
                cus_city: "Dhaka",
                cus_postcode: "1000",
                cus_country: "Bangladesh",

                shipping_method: "NO",
                product_name: event.title,
                product_category: event.category,
                product_profile: "general",
                num_of_item: String(ticketQuantity),

                value_a: String(payment._id)
            });
        } catch (error) {
            await Payment.findByIdAndUpdate(payment._id, {
                $set: { status: "FAILED" }
            });

            throw error;
        }

        if (
            gatewaySession.status !== "SUCCESS" ||
            !gatewaySession.GatewayPageURL
        ) {
            await Payment.findByIdAndUpdate(payment._id, {
                $set: { status: "FAILED" }
            });

            return res.status(502).json({
                success: false,
                message:
                    gatewaySession.failedreason ||
                    "Could not start payment session."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Payment session created.",
            gatewayUrl: gatewaySession.GatewayPageURL,
            tranId
        });

    } catch (error: unknown) {
        console.error("Payment initiation error:", error);

        if (paymentId) {
            await Payment.findOneAndUpdate(
                {
                    _id: paymentId,
                    status: "Initiated"
                },
                {
                    $set: { status: "FAILED" }
                }
            ).catch((updateError) => {
                console.error(
                    "Could not update failed payment:",
                    updateError
                );
            });
        }

        const message =
            error instanceof Error
                ? error.message
                : "Payment initiation failed.";

        return res.status(500).json({
            success: false,
            message
        });
    }
};


// Verify successful SSLCommerz payment
const handleSuccessfulPayment = async (
    req: ExpressRequest,
    res: Response,
    fromIPN = false
) => {
    const frontendUrl = process.env.FRONTEND_URL;

    try {
        const { tran_id, val_id } = req.body;

        if (!tran_id || !val_id) {
            return res.status(400).send(
                "Missing transaction information."
            );
        }

        if (!frontendUrl) {
            return res.status(500).send(
                "Frontend URL is not configured."
            );
        }

        const payment = await Payment.findOne({
            tranId: String(tran_id)
        });

        if (!payment) {
            return res.status(404).send(
                "Payment record not found."
            );
        }

        // Prevent duplicate ticket creation
        if (payment.status === "SUCCESS") {
            if (fromIPN) {
                return res.status(200).send(
                    "Payment already processed."
                );
            }

            return res.redirect(
                `${frontendUrl}/payment/result?status=success&tranId=${encodeURIComponent(String(tran_id))}`
            );
        }

        if (payment.status === "REVIEW") {
            return res.status(202).send(
                "Payment is awaiting manual verification."
            );
        }

        if (
            payment.status !== "Initiated" &&
            payment.status !== "EXPIRED"
        ) {
            return res.status(400).send(
                "Payment is no longer active."
            );
        }

        // Verify transaction directly with SSLCommerz
        const validation = await validateSSLCommerzPayment(
            String(val_id)
        );

        const validAmount =
            Math.abs(
                Number(validation.amount) - payment.amount
            ) < 0.01;

        const isValid =
            ["VALID", "VALIDATED"].includes(validation.status) &&
            validation.tran_id === payment.tranId &&
            validation.val_id === String(val_id) &&
            validation.currency === "BDT" &&
            validAmount;

        if (!isValid) {
            return res.status(400).send(
                "Payment verification failed."
            );
        }

        // Risky or late payments require manual review
        const reservationExpired =
            payment.status === "EXPIRED" ||
            payment.expiresAt <= new Date();

        const requiresReview =
            String(validation.risk_level) === "1" ||
            reservationExpired;

        if (requiresReview) {
            const reviewReason =
                String(validation.risk_level) === "1"
                    ? "SSLCommerz flagged this transaction for manual review."
                    : "Payment was verified after the ticket reservation expired.";

            const updatedPayment = await Payment.findOneAndUpdate(
                {
                    _id: payment._id,
                    status: {
                        $in: ["Initiated", "EXPIRED"]
                    }
                },
                {
                    $set: {
                        status: "REVIEW",
                        valId: String(val_id),
                        bankTranId: validation.bank_tran_id,
                        reviewReason
                    }
                },
                {
                    new: true
                }
            );

            if (!updatedPayment) {
                const latestPayment = await Payment.findById(
                    payment._id
                );

                if (latestPayment?.status === "SUCCESS") {
                    if (fromIPN) {
                        return res.status(200).send(
                            "Payment already processed."
                        );
                    }

                    return res.redirect(
                        `${frontendUrl}/payment/result?status=success&tranId=${encodeURIComponent(String(tran_id))}`
                    );
                }

                if (latestPayment?.status === "REVIEW") {
                    return res.status(202).send(
                        "Payment is awaiting manual verification."
                    );
                }

                return res.status(409).send(
                    "Payment status changed. Please check the transaction."
                );
            }

            return res.status(202).send(
                "Payment received but requires manual verification. No tickets have been issued."
            );
        }

        const session = await mongoose.startSession();

        let expiredDuringProcessing = false;

        try {
            await session.withTransaction(async () => {
                expiredDuringProcessing = false;

                const currentPayment = await Payment.findById(
                    payment._id
                ).session(session);

                if (!currentPayment) {
                    throw new Error("Payment record not found.");
                }

                // Another callback may already have completed payment
                if (
                    currentPayment.status === "SUCCESS" ||
                    currentPayment.status === "REVIEW"
                ) {
                    return;
                }

                if (
                    currentPayment.status !== "Initiated" &&
                    currentPayment.status !== "EXPIRED"
                ) {
                    throw new Error(
                        "Payment is no longer active."
                    );
                }

                // Check reservation expiry again
                if (
                    currentPayment.status === "EXPIRED" ||
                    currentPayment.expiresAt <= new Date()
                ) {
                    currentPayment.status = "REVIEW";
                    currentPayment.valId = String(val_id);
                    currentPayment.bankTranId =
                        validation.bank_tran_id;
                    currentPayment.reviewReason =
                        "Payment was verified, but the reservation expired during processing.";

                    await currentPayment.save({ session });

                    expiredDuringProcessing = true;
                    return;
                }

                // Create exactly one ticket per purchased ticket
                // A seat is assigned only when the payment contains seats.
                const ticketDocuments = Array.from(
                    { length: currentPayment.quantity },
                    (_, index) => {
                        const seat = currentPayment.seats[index];

                        const seatSurcharge = seat
                            ? ("ABCD".includes(seat[0]) ? 400 : 300)
                            : 0;

                        return new Ticket({
                            user: currentPayment.user,
                            event: currentPayment.event,
                            organization: currentPayment.organization,
                            ticketType: currentPayment.ticketType,
                            ...(seat ? { seat } : {}),
                            price:
                                currentPayment.ticketPrice +
                                seatSurcharge,
                            qrToken: randomUUID(),
                            status: "Confirmed",
                            date: new Date()
                        });
                    }
                );

                const createdTickets = await Promise.all(
                    ticketDocuments.map((ticket) =>
                        ticket.save({ session })
                    )
                );

                const ticketIds: mongoose.Types.ObjectId[] =
                    createdTickets.map((ticket) => ticket._id);

                // Update payment record
                currentPayment.tickets = ticketIds;
                currentPayment.status = "SUCCESS";
                currentPayment.valId = String(val_id);
                currentPayment.bankTranId =
                    validation.bank_tran_id;
                currentPayment.reviewReason = undefined;

                await currentPayment.save({ session });

                // Update customer's purchased tickets
                await User.findByIdAndUpdate(
                    currentPayment.user,
                    {
                        $addToSet: {
                            bookedTickets: {
                                $each: ticketIds
                            }
                        }
                    },
                    { session }
                );
            });

        } finally {
            await session.endSession();
        }

        if (expiredDuringProcessing) {
            return res.status(202).send(
                "Payment received but requires manual verification."
            );
        }

        const latestPayment = await Payment.findById(payment._id);

        if (latestPayment?.status === "REVIEW") {
            return res.status(202).send(
                "Payment is awaiting manual verification."
            );
        }

        if (fromIPN) {
            return res.status(200).send(
                "Payment verified successfully."
            );
        }

        return res.redirect(
            `${frontendUrl}/payment/result?status=success&tranId=${encodeURIComponent(String(tran_id))}`
        );

    } catch (error: unknown) {
        console.error("Payment verification error:", error);

        const mongoError = error as {
            code?: number;
        };

        if (mongoError.code === 11000) {
            await Payment.findOneAndUpdate(
                {
                    tranId: String(req.body?.tran_id),
                    status: {
                        $in: ["Initiated", "EXPIRED"]
                    }
                },
                {
                    $set: {
                        status: "REVIEW",
                        valId: req.body?.val_id,
                        reviewReason:
                            "Payment was verified, but ticket creation encountered a seat or duplicate-key conflict. Manual review is required."
                    }
                }
            ).catch((updateError) => {
                console.error(
                    "Could not mark payment for review:",
                    updateError
                );
            });

            return res.status(202).send(
                "Payment received but ticket creation requires manual review."
            );
        }

        return res.status(500).send(
            "Payment verification could not be completed."
        );
    }
};


// Handle failed payment callback
export const failPayment = async (
    _req: ExpressRequest,
    res: Response
) => {
    return res.status(200).send(
        "Payment was not completed. Reservation will expire automatically."
    );
};


// Handle cancelled payment callback
export const cancelPayment = async (
    _req: ExpressRequest,
    res: Response
) => {
    return res.status(200).send(
        "Payment was cancelled. Reservation will expire automatically."
    );
};


// Handle SSLCommerz IPN notifications
export const paymentIPN = async (
    req: ExpressRequest,
    res: Response
) => {
    try {
        return await handleSuccessfulPayment(req, res, true);
    } catch (error) {
        console.error("Payment IPN error:", error);

        return res.status(500).send(
            "IPN processing failed."
        );
    }
};


// Handle browser success callback
export const successPayment = (
    req: ExpressRequest,
    res: Response
) => {
    return handleSuccessfulPayment(req, res, false);
};


// Retrieve tickets belonging to the logged-in customer
export const getPaymentTickets = async (
    req: AuthRequest,
    res: Response
) => {
    try {
        const { tranId } = req.params;
        const userId = req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const payment = await Payment.findOne({
            tranId,
            user: userId,
            status: "SUCCESS"
        }).populate({
            path: "tickets",
            populate: [
                {
                    path: "event",
                    select: "title venue location eventDate image"
                },
                {
                    path: "user",
                    select: "firstName lastName email phoneNumbers"
                }
            ]
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Successful payment or its tickets were not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Tickets retrieved successfully.",
            tranId: payment.tranId,
            tickets: payment.tickets
        });

    } catch (error) {
        console.error("Get payment tickets error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve your tickets."
        });
    }
};