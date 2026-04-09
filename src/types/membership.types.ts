import mongoose from "mongoose";
export interface IMembership {
  platform: string;
  plan:string;
  createdBy: mongoose.Schema.Types.ObjectId;
  members: mongoose.Schema.Types.ObjectId[];
  joinRequests: mongoose.Schema.Types.ObjectId[];
  capacity: number;
  price: number;
  benefits: string;
  features: string;
}
