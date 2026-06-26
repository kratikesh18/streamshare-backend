import mongoose from "mongoose";
import { IMembership } from "../types/membership.types";

const membershipSchema = new mongoose.Schema<IMembership>(
  {
    platform: {
      type: String,
      enum: [
        "Spotify",
        "Netflix",
        "JioHostar",
        "YouTube Premium",
        "Amazon Prime Music",
      ],
      trim: true,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
      required: true,
      default: [],
      // unique:true
    },
    price: {
      type: Number,
      required: true,
    },
    plan: {
      type: String,
      required: true,
      trim: true,
    },
    joinRequests: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
      select:false
    },
  },
  { timestamps: true },
);

const Membership =
  (mongoose.models.Membership as mongoose.Model<IMembership>) ||
  mongoose.model<IMembership>("Membership", membershipSchema);

export { Membership };
