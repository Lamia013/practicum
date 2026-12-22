import mongoose, { Schema, Document } from "mongoose";

export interface IPayment extends Document {
    user: mongoose.Types.ObjectId;
    tickets: mongoose.Types.ObjectId[];
    amount: number;
    method: string;
    status: "SUCCESS" | "PENDING" | "FAILED" | "REFUNDED";
    transactionId?: string;
    date: Date;
}

const paymentSchema = new Schema<IPayment>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0
        },

        method: {
            type: String,
            required: true
        },
        tickets: {
            type: [Schema.Types.ObjectId],
            ref: "Ticket",
            default: []
        },

        status: {
            type: String,
            enum: ["SUCCESS", "PENDING", "FAILED", "REFUNDED"],
            default: "PENDING"
        },

        transactionId: {
            type: String,
            trim: true
        },

        date: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

const Payment = mongoose.model<IPayment>(
    "Payment",
    paymentSchema
);

export default Payment;