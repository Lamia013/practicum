
import type { Response } from "express";
import { Readable } from "stream";
import cloudinary from "../config/cloudinary.js";
import type { AdminRequest } from "../middleware/adminMiddleware.js";

export const uploadEventImage = async (
    req: AdminRequest,
    res: Response
) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image."
            });
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];

        if (!allowedTypes.includes(req.file.mimetype)) {
            return res.status(400).json({
                success: false,
                message: "Only JPG, PNG, WEBP, and GIF images are allowed."
            });
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME ||
            !process.env.CLOUDINARY_API_KEY ||
            !process.env.CLOUDINARY_API_SECRET) {
            console.error("Cloudinary environment variables are missing.");

            return res.status(500).json({
                success: false,
                message: "Cloudinary configuration is incomplete. Check backend environment variables."
            });
        }

        const imageUrl = await new Promise<string>((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "shi-guang/events",
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) {
                        console.error("Cloudinary response error:", error);
                        reject(error);
                        return;
                    }

                    if (!result?.secure_url) {
                        reject(new Error("Cloudinary did not return an image URL."));
                        return;
                    }

                    resolve(result.secure_url);
                }
            );

            Readable.from(req.file!.buffer).pipe(uploadStream);
        });

        return res.status(200).json({
            success: true,
            message: "Event image uploaded successfully.",
            image: imageUrl
        });

    } catch (error: any) {
        console.error("Event image upload error:", error);
        console.error("Cloudinary error message:", error?.message);
        console.error("Cloudinary error code:", error?.http_code);

        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to upload event image."
        });
    }
};
