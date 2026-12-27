
import mongoose, { Schema, Document } from "mongoose";

export interface IFeedback extends Document {
    user: mongoose.Types.ObjectId;
    event: mongoose.Types.ObjectId;
    organization: mongoose.Types.ObjectId;
    date: Date;
    rating: number;
    comment: string;
}

const feedbackSchema = new Schema<IFeedback>(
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

        date: {
            type: Date,
            default: Date.now
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 1000
        }
    },
    {
        timestamps: true
    }
);

// One feedback per user per event.
feedbackSchema.index(
    { user: 1, event: 1 },
    { unique: true }
);

const Feedback = mongoose.model<IFeedback>(
    "Feedback",
    feedbackSchema
);

export default Feedback;
