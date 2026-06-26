import mongoose, { Document } from "mongoose";

export interface IUser {
  username: string;
  password: string;
  email: string;
  refreshToken : string

  //methods
  generatedAccessToken(): string;
  generateRefreshToken():string;
  checkPassword(password:string):Promise<boolean>
}
