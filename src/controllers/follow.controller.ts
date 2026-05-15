import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { Follow } from "../models/follows.model";
import { ApiResponse } from "../utils/ApiResponse";
import { followRouter } from "../routes/follow.routes";

const followUser = asyncHandler(async (req: Request, res: Response) => {
  //who is following is authenticated user
  const followerId = req.user._id;

  //who is gonna follow is can be taken from params
  const { userId: profile_id } = req.params;

  //check if following to self
  if (followerId.toString() === profile_id.toString()) {
    throw new ApiError(400, "cannot follow yourself");
  }
  //check if already following ?
  const isAlreadyfollowing = await Follow.exists({
    profile: profile_id,
    follower: followerId,
  });

  if (isAlreadyfollowing) {
    throw new ApiError(400, " Already Following.");
  }
  //just add an entry in this model
  const follow = await Follow.create({
    profile: profile_id,
    follower: followerId,
  });

  //return the follow sucdessfully

  return res
    .status(200)
    .json(new ApiResponse(200, "Followed Sucessfully.", follow));
});

const unfollowUser = asyncHandler(async (req: Request, res: Response) => {
  const followerId = req.user._id;
  const { userId } = req.params;

  //find and delete
  const deletecount = await Follow.findOneAndDelete({
    profile: userId,
    follower: followerId,
  });

  // console.log(deletecount);
  if (!deletecount) {
    throw new ApiError(400, "Failed unfollowing");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Unfollowed Successfully.", deletecount));
});
const getFollowingList = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user._id;

  //get the profiles

  const followings = await Follow.find({ follower: userId })
    .populate("profile", "name username")
    .select("profile");

  return res
    .status(200)
    .json(new ApiResponse(200, "followers fetched successfullly", followings));
});
export { followUser, unfollowUser, getFollowingList };
