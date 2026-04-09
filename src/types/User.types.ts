import mongoose, { Document } from "mongoose";

export interface IUser {
  username: string;
  password: string;
  email: string;
  membershipsCreated: mongoose.Schema.Types.ObjectId[];
  joinedMemberships: mongoose.Schema.Types.ObjectId[];
  refreshToken : string

  //methods
  generatedAccessToken(): string;
  generateRefreshToken():string;
  checkPassword(password:string):Promise<boolean>
}
