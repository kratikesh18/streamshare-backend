import mongoose, { Document, Types } from "mongoose";
export interface IMembership extends Document{
  platform: string;
  plan: string;
  createdBy: mongoose.Types.ObjectId;
  members: Types.Array<Types.ObjectId>;
  joinRequests: Types.Array<Types.ObjectId>;
  capacity: number;
  price: number;
  benefits: string;
  features: string;
}

export interface IJoinedMembershipsUser {
  _id: string;
  joinedMemberships: [
    {
      _id: string;
      platform: string;
      capacity: number;
      createdBy: {
        _id: string;
        name: "string";
      };
      members: [string];
      price: number;
      plan: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    },
  ];
}
