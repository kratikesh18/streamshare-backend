import { NextFunction, Request, Response } from "express";
import { User, UserDocument } from "../models/user.model";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import jwt, { JwtPayload } from "jsonwebtoken";

export interface AccesstokenPayload extends JwtPayload {
  _id: string;
  email: string;
}

declare module "express" {
  interface Request {
    user: UserDocument;
  }
}

export const verifyJWT = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      //extracting token
      const token =
        (await req.cookies?.accessToken) ||
        req.header("Authorization")?.replace("Bearer ", "");

      // console.log("printing cookies ", req.cookies)

      if (!token) {
        throw new ApiError(401, "UnAuthorized.");
      }

      //verify the jwt
      const decodedJwt: AccesstokenPayload = jwt.verify(
        token,
        process.env.ACCESS_TOKEN_SECRET!,
      ) as AccesstokenPayload;

      if (!decodedJwt) {
        throw new ApiError(401, "Failed to verify jwt.");
      }

      //in accesstoken we are having _id and email
      //finding user accordingly
      const user: UserDocument | null = await User.findById(
        decodedJwt._id,
      ).select("+_id");

      if (!user) {
        throw new ApiError(404, "Invalid JWT credentials.");
      }

      //now we have to assign user as property to the reqest
      req.user = user;

      next();
    } catch (error) {
      if (error instanceof Error)
        throw new ApiError(401, error?.message || "Invalid access token.");
    }
  },
);
