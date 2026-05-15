import mongoose from "mongoose";

export interface INotification {
  userId: mongoose.Schema.Types.ObjectId;
  content: string;
  isUnRead: boolean;
}
