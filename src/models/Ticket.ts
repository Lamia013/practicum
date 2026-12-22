import mongoose, { Schema, Document } from "mongoose";

export interface ITicket extends Document {
    user: mongoose.Types.ObjectId;
    event: mongoose.Types.ObjectId;
    organization: mongoose.Types.ObjectId;
    overseenBy?: mongoose.Types.ObjectId;
    status: string;
    date: Date;
}

const ticketSchema = new Schema<ITicket>(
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

        overseenBy: {
            type: Schema.Types.ObjectId,
            ref: "Admin"
        },

        status: {
            type: String,
            required: true,
            enum: ["Pending", "Confirmed", "Cancelled"],
            default: "Pending"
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

const Ticket = mongoose.model<ITicket>("Ticket", ticketSchema);

export default Ticket;