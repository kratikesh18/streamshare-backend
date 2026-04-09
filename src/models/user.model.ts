import mongoose, { HydratedDocument, Schema } from "mongoose";
import { IUser } from "../types/User.types";
import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";

export type UserDocument = HydratedDocument<IUser>;

const UserSchema = new mongoose.Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique:true,
      trim: true,
    },
    // isAdmin: {
    //   type: boolean,
    //   required: true,
    //   default: false,
    // },
    email: {
      type: String,
      required: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please use a valid email"],
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    membershipsCreated: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Membership",
      default: [],
      // unique:true
    },
    joinedMemberships: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Membership",
      default: [],
    },
    refreshToken: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

UserSchema.pre<IUser>("save", async function () {
  //if the password is not modified then return the next function
  const user = this as HydratedDocument<IUser>;
  if (!user.isModified("password")) {
    // return next();
    return;
  }

  user.password = await bcrypt.hash(user.password, 10);
  // return next();           //return next is deprecated
});

//methods for usermodel
UserSchema.methods.checkPassword = async function (password: string) {
  // console.log("printing passwords : ", this.password, password)
  return bcrypt.compare(password, this.password);
};

//Generating accesstoken
UserSchema.methods.generatedAccessToken = function () {
  const payload = {
    _id: this._id,
    email: this.email,
  };

  const secret = process.env.ACCESS_TOKEN_SECRET!;
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRY! || "1d";

  return jwt.sign(payload, secret, { expiresIn } as SignOptions);
};

//generating refreshtoken
UserSchema.methods.generateRefreshToken = function () {
  const payload = { _id: this._id };
  const secret = process.env.REFRESH_TOKEN_SECRET!;
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRY! || "7d";

  return jwt.sign(payload, secret, { expiresIn } as SignOptions);
};

const User =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);

export { User };
