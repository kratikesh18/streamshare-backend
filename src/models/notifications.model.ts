import mongoose, { Schema } from "mongoose";
import { INotification } from "../types/notification.types";

const NotificationSchema = new mongoose.Schema<INotification>(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    entity: {
      type: Schema.Types.ObjectId,
      ref: "Membership",
      required: true,
    },
    entityType: {
      type: String,
      enum: ["Follow", "joinRequest", "Membership", "approvedRequest"],
    },
    isUnRead: {
      type: Boolean,
      default: true,
      required: true,
    },
    status: {
      type: String,
      enum: ["approved", "pending", "denied"],
      required: false,
    },
  },
  { timestamps: true },
);

const Notification =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>("Notification", NotificationSchema);

export { Notification };
