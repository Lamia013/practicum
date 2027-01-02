import express, { type Application, type Request, type Response } from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import seatRoutes from "./routes/seatRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js"; 
import adminRoutes from "./routes/adminRoutes.js";
import organizationRoutes from "./routes/organizationRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";

const app: Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/seats", seatRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/organization", organizationRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/recommendations", recommendationRoutes);


app.get("/", (req: Request, res: Response) => {
    res.send("Hello World");
});

// Test API
app.get("/api/health", (req: Request, res: Response) => {
    res.json({
        success: true,
        message: "Backend connected successfully!"
    });
});

export default app;