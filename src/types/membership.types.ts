import mongoose from "mongoose";
export interface IMembership {
  platform: string;
  plan: string;
  createdBy: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  joinRequests: mongoose.Types.ObjectId[];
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
