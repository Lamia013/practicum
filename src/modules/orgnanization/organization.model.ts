// import mongoose, { Schema, Document } from "mongoose";
// import { IOrganization } from "./organization.interface.js";

// const organizationSchema = new Schema<IOrganization>(
//     {
//         firstName: {
//             type: String,
//             required: true,
//             trim: true
//         },

//         lastName: {
//             type: String,
//             required: true,
//             trim: true
//         },

//         password: {
//             type: String,
//             required: true
//         },

//         location: {
//             city: {
//                 type: String,
//                 required: true
//             },
//             road: {
//                 type: String,
//                 required: true
//             },
//             zipCode: {
//                 type: String,
//                 required: true
//             }
//         },

//         website: {
//             type: String,
//             trim: true
//         },

//         phoneNumbers: {
//             type: [String],
//             default: []
//         },

//         email: {
//             type: String,
//             required: true,
//             unique: true,
//             lowercase: true,
//             trim: true
//         }
//     },
//     {
//         timestamps: true
//     }
// );


// export const Organization = mongoose.model<IOrganization>(
//     "Organization",
//     organizationSchema
// );