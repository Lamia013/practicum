
import mongoose, { Schema, Document } from "mongoose";
import { TICKET_TYPES, type TicketTypeName } from "./Ticket.js";

export const PAYMENT_STATUSES = [
    "Initiated",
    "REVIEW",
    "SUCCESS",
    "FAILED",
    "REFUNDED",
    "EXPIRED"
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface IPayment extends Document {
    user: mongoose.Types.ObjectId;
    event: mongoose.Types.ObjectId;
    organization: mongoose.Types.ObjectId;
    tickets: mongoose.Types.ObjectId[];

    ticketType: TicketTypeName;
    seats: string[];
    quantity: number;
    ticketPrice: number;
    ticketTotal: number;
    seatSurcharge: number;
    amount: number;

    method: string;
    status: PaymentStatus;

    tranId: string;
    valId?: string;
    bankTranId?: string;
    reviewReason?: string;

    date: Date;
    expiresAt: Date;
}

const paymentSchema = new Schema<IPayment>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        event: {
            type: Schema.Types.ObjectId,
            ref: "Event",
            required: true
        },

        organization: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true
        },

        tickets: {
            type: [Schema.Types.ObjectId],
            ref: "Ticket",
            default: []
        },

        ticketType: {
            type: String,
            enum: [...TICKET_TYPES],
            required: true
        },

        seats: {
            type: [String],
            default: []
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Ticket quantity must be a whole number."
            }
        },

        ticketPrice: {
            type: Number,
            required: true,
            min: 0
        },

        ticketTotal: {
            type: Number,
            required: true,
            min: 0
        },

        seatSurcharge: {
            type: Number,
            required: true,
            min: 0
        },

        amount: {
            type: Number,
            required: true,
            min: 1
        },

        method: {
            type: String,
            default: "SSLCommerz"
        },

        status: {
            type: String,
            enum: PAYMENT_STATUSES,
            default: "Initiated",
            required: true
        },

        tranId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        valId: {
            type: String,
            trim: true
        },

        bankTranId: {
            type: String,
            trim: true
        },

        reviewReason: {
            type: String,
            trim: true
        },

        date: {
            type: Date,
            default: Date.now
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Prevent two Initiated or REVIEW payments
// from reserving the same seat for the same event.
paymentSchema.index(
    { event: 1, seats: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: {
                $in: ["Initiated", "REVIEW"]
            }
        }
    }
);

const Payment = mongoose.model<IPayment>(
    "Payment",
    paymentSchema
);

export default Payment;
