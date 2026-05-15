import mongoose from "mongoose";
import { INotification } from "../types/notification.types";

const NotificationSchema = new mongoose.Schema<INotification>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 55,
    },
    isUnRead: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { timestamps: true },
);

const Notification =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>("Notification", NotificationSchema);

export { Notification };
