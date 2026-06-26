import path from "node:path";
import { User } from "../models/user.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { Follow } from "../models/follows.model";
import { Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { Membership } from "../models/membership.model";

const generateAccessRefreshToken = async (userID: string) => {
  try {
    //find the user by id
    const user = await User.findById(userID);
    if (!user) {
      throw new Error("User not found.");
    }

    const accessToken = user.generatedAccessToken();
    const refreshToken = user.generateRefreshToken();

    if (!accessToken || !refreshToken) {
      throw new Error("Token failed to generate");
    }

    user.refreshToken = refreshToken;

    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error: any) {
    throw new ApiError(503, `Failed Generating Tokens: ${error.message}`);
  }
};

const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  //checking if same email exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    throw new ApiError(409, "User with this email exists");
  }

  //if not then add the entry
  const createdUser = await User.create({ email, username, password });

  const userToSend = await User.findById(createdUser._id).select("-password");

  if (!userToSend) {
    throw new ApiError(500, "Error Occured while registering user");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Registered Successfully.", userToSend));
});

const login = asyncHandler(async (req, res) => {
  // console.log(req.body)
  const { email, password } = req.body;

  //find the user with same identifier
  const existingUser = await User.findOne({ email }).select(
    " -refreshToken +password",
  );
  // console.log(existingUser)

  if (!existingUser) {
    throw new ApiError(401, "User Does Not Exists.");
  }

  // console.log("chedking password")
  //check for password is valid or not
  const isPasswordValid = await existingUser.checkPassword(password);

  // console.log("checking if password valid", isPasswordValid)

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid Password.");
  }

  // now we have to generate tokens
  const { accessToken, refreshToken } = await generateAccessRefreshToken(
    existingUser._id.toString(),
  );

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || true,
  };

  const user = await User.findById(existingUser._id).select(
    "-password -refreshToken",
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(200, "Login Successfull.", {
        user,
        accessToken,
        // refreshToken
      }),
    );
});

const regenerateTokens = asyncHandler(async (req, res) => {
  const existingToken = req.cookies.refreshToken || req.body.refreshToken;
  console.log(req.cookies);
  if (!existingToken) {
    throw new ApiError(402, "Unauthorized: Refresh Token not found");
  }

  //we got the token

  //verifying and decoding the refreshToken
  let decodedToken;
  try {
    decodedToken = jwt.verify(
      existingToken,
      process.env.REFRESH_TOKEN_SECRET!,
    ) as JwtPayload;
  } catch (error: any) {
    console.log(error.message);
    throw new ApiError(400, "Invalid Token or expired");
  }

  //find the user according to the decoded _id
  const user = await User.findById(decodedToken._id);
  if (!user) throw new ApiError(404, "user not found");

  //if user is found then match the existing refresh token and to the userdbStored refreshtoken
  if (user.refreshToken != existingToken) {
    throw new ApiError(401, "refreshToken  already used");
  }

  //now if we clears all cases then time to generate tokens
  const { accessToken, refreshToken } = await generateAccessRefreshToken(
    user._id.toString(),
  );

  //COOKIE OPTIONS
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "Production",
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(new ApiResponse(200, "succesfully restored tokens", null));
});

const getProfile = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, "user data fetched successfully.", req.user));
});

const logout = asyncHandler(async (req, res) => {
  //remove the refreshtoken from the db
  await User.findByIdAndUpdate(req.user?._id, {
    $unset: {
      refreshToken: 1,
    },
  });

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, "Logout Successfull.", null));
});

const getUserById = asyncHandler(async (req: Request, res) => {
  const userId = req.params.id;

  const followingId = req.user._id;

  if (!userId) {
    throw new ApiError(404, "user key not recieved.");
  }

  const userData = await User.findById(userId).select(
    "username email membershipsCreated ",
  );
  // .populate({
  //   path: "membershipsCreated",
  //   populate: [
  //     { path: "createdBy", select: "username" },
  //     { path: "members", select: "username " },
  //   ],
  // });

  const membershipsCreated = await Membership.find({
    createdBy: userId,
  }).populate("members", "username").select("-__v");

  // console.log(membershipsCreated);

  if (!userData) {
    throw new ApiError(404, "User with the key Not found.");
  }

  // console.log(userId);
  // console.log(followingId);
  //check if user is following the profile holder
  const isFollowing = await Follow.exists({
    profile: userId,
    follower: followingId,
  });

  // console.log(isFollowing); // console.log(userData)
  return res.status(200).json(
    new ApiResponse(400, "User data fetched successfully", {
      membershipsCreated,
      userData,
      isFollowing: isFollowing ? true : false,
    }),
  );
});

export { register, login, getProfile, logout, getUserById, regenerateTokens };
