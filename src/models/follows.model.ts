import mongoose, { HydratedDocument } from "mongoose";
import { followUser } from "../controllers/follow.controller";
interface IFollow {
  profile: mongoose.Types.ObjectId;
  follower: mongoose.Types.ObjectId;
}

export type FollowDocument = HydratedDocument<IFollow>;


const followSchema = new mongoose.Schema<IFollow>(
  {
    profile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

//duplicate follow ko prevent karna
followSchema.index({ profile: 1, follower: 1 }, { unique: true });

const Follow =
  (mongoose.models.Follow as mongoose.Model<IFollow>) ||
  mongoose.model<IFollow>("Follow", followSchema);

export { Follow };
