import mongoose, { HydratedDocument } from "mongoose";
import { Membership } from "../models/membership.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { IJoinedMembershipsUser, IMembership } from "../types/membership.types";
import { User } from "../models/user.model";
import { Types } from "mongoose";
import { Request, Response } from "express";
import { Follow, FollowDocument } from "../models/follows.model";

const createMembership = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw new ApiError(401, "Unauthenticated, User not found.");
  }

  //check inputs
  const { platform, capacity, price, plan } = req.body;

  if (!platform || !capacity || !price || !plan) {
    throw new ApiError(406, "All Fields are neccessory.");
  }

  //create the membership
  const membership: HydratedDocument<IMembership> = new Membership({
    plan,
    capacity,
    price,
    createdBy: user._id,
    members: [user._id],
    platform,
  });

  await membership.save();

  if (!membership) {
    throw new ApiError(500, "failed to create Membership.");
  }

  //we have to update the user
  const userToUpdate = await User.updateOne(
    { _id: user._id },
    {
      $addToSet: {
        membershipsCreated: membership._id,
        joinedMemberships: membership._id,
      },
    },
  );
  // console.log(userToUpdate)
  if (!(userToUpdate.modifiedCount === 1)) {
    throw new ApiError(500, "Failed to update user");
  }

  //if membership is created then we have to send it
  return res
    .status(200)
    .json(new ApiResponse(200, "Membership Created Successfully.", membership));
});

const getMembershipById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const membershipData = await Membership.findById(id)
    .populate("members", ["name"])
    .populate("createdBy", "name")
    .select("-joinRequests -__v");
  //group admin details
  // const adminData = await User.findById(membershipData?.createdBy)

  if (!membershipData) {
    throw new ApiError(404, "Membership with this id not found.");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Membership Feteched Successfull", membershipData),
    );
});

const getAllMemberships = asyncHandler(async (req, res) => {
  const allMemberships = await Membership.find()
    .populate("members", ["username"])
    .populate("createdBy", ["username"])
    .select("-joinRequests -__v")
    .limit(5);

  if (!allMemberships) {
    throw new ApiError(500, "Failed To Fetch All Memberships");
  }

  // console.log("number of memberships fetched " , allMemberships.length)
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "All memberships fetched successfully.",
        allMemberships,
      ),
    );
});

const getMyMemberships = asyncHandler(async (req, res) => {
  //to get my memberships
  //find the user by memberships
  if (!req.user?._id) {
    throw new ApiError(401, "unauthorized.");
  }

  const userId = req.user._id.toString();
  // console.log(req.user);

  // const myMemberships = await Membership.aggregate([
  //   { $match: { createdBy: new mongoose.Types.ObjectId(userId as string) } },
  //   {$lookup:{
  //     from:"users",   //to go in users
  //     localField:"members", //members are my localfield
  //     foreignField:"_id", //this memberid's foreign is key is _id because there she is pk
  //     as:"membersData"
  //   }}
  // ]);

  // this shit can be also done by user.findbyId(id).populate(mbmershipsCreated)
  const myMemberships = await Membership.find({
    // createdBy: `${userId}`,
    createdBy: new Types.ObjectId(userId),
  })
    .populate("members", "username")
    .populate("createdBy", "username")
    .lean();
  // .populate("members", "name", "User", "createdBy");

  // console.log(myMemberships);
  // const myMemberships = await User.findById(userId)
  //   .populate("membershipsCreated")
  //   .select("membershipsCreated");

  if (myMemberships.length === 0) {
    throw new ApiError(404, "Memberships not found.");
  }

  // if (myMemberships?.membershipsCreated.length === 0) {
  //   throw new ApiError(404, "Memberships not found.");
  // }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Your memberships fetched successfully",
        myMemberships,
      ),
    );
});

const deleteMembership = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  //delete a membership if created and userid matcches
  //firstly we have to fetch the memberships
  if (!id) {
    throw new ApiError(400, "Membership Id Not found.");
  }

  const membershipDetails = await Membership.findById(id);

  if (!membershipDetails) {
    throw new ApiError(404, "Membership Not found.");
  }

  const { createdBy } = membershipDetails;
  // console.log(`createdby : ${createdBy + ""}\nUserId : ${userId}`);

  if (!(createdBy + "" === userId + "")) {
    console.log("!(createdBy === id) returns :", !(createdBy + "" === id + ""));
    throw new ApiError(403, "ownership ambiguity.");
  }

  //after deleting then we have to remove the entry from usermodel
  //TODO: Add transactions here
  await Membership.findByIdAndDelete(id);

  //remov
  await User.findByIdAndUpdate(
    userId,
    {
      $pull: {
        membershipsCreated: id,
        joinedMemberships: id,
      },
    },
    { new: true },
  );

  // await User.updateMany({ joinedMemberships: id }, { $pull: { id } });

  const updatedMemberships = await Membership.find().populate(
    "members",
    "username",
  );
  //after the user updated we are safe to return response

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Deleted Membership Successfully",
        updatedMemberships,
      ),
    );
});

const joinMembership = asyncHandler(async (req, res) => {
  //how can someone join the membership
  //user should be authorized
  //user is not already joined
  //user cannot be author //if he is author then he is already member

  const userId = req.user._id;
  const { id: membershipId } = req.params;

  // convert all the ids to the expected

  // const userIdProper = new mongoose.Schema.Types.ObjectId(userId.toString());
  //find if the membership exists or not

  const membership = await Membership.findById(membershipId);

  if (!membership) {
    throw new ApiError(404, "Membership Not found.");
  }

  const ifUserJoined = membership.members.some(
    (memberId) => memberId.toString() == userId.toString(),
  );

  if (ifUserJoined) {
    throw new ApiError(409, "Already Joined.");
  }
  //TODO:  add a logic of creating request not directly adding it to membership
  // membership.joinRequests.push(userIdProper);

  // const memvership = await membership.save();
  //TODO: Add transactional here
  //we have to update both user and membership details

  // await User.findByIdAndUpdate(userId, {
  //   $addToSet: { joinedMemberships: membershipId },
  // });

  const updatedMembership = await Membership.findByIdAndUpdate(
    membershipId,
    {
      $addToSet: { joinRequests: userId },
    },
    { new: true },
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Membership Joined Successfully.",
        updatedMembership,
      ),
    );
});

const leaveMembership = asyncHandler(async (req, res) => {
  //HOW CAN SOMEONE LEAVE MEMBERSHIP
  //PERSON SHOULD BE AUTHORIZED
  //PERSON SHOULD BE MEMBER  //TODO : USER CANNOT LEAVE DIRECTLY IT REQUEST DELETION/REMOVAL
  //IF USER IS CREATER
  //then he cannot

  const _id = req.user._id;
  const userId = new mongoose.Types.ObjectId(_id.toString());
  const { id } = req.params;

  const membershipData = await Membership.findById(id);
  if (!membershipData) {
    throw new ApiError(404, "Membership Not found.");
  }
  //Creator cannot leave the membership
  if (membershipData.createdBy.toString() === userId.toString()) {
    // console.log(userId === membershipData.createdBy)
    console.log("user is equal to creator");
    throw new ApiError(401, "You are Creator");
  }

  const ifMember = membershipData.members.some(
    (memberId) => memberId.toString() === userId.toString(),
  );

  if (!ifMember) {
    throw new ApiError(403, "Not a member.");
  }

  //now we can confirm that he is member so pull membership id from user and pull the userid from membership
  //todo : add transcational here

  await User.findByIdAndUpdate(userId, { $pull: { joinedMemberships: id } });

  const membershipInfo = await Membership.findByIdAndUpdate(
    id,
    { $pull: { members: userId } },
    { new: true },
  );

  return res
    .status(200)
    .json(new ApiResponse(200, "Membership leaved.", membershipInfo));
});

const getMembershipsUserJoined = asyncHandler(async (req, res) => {
  // user should be authenticated
  const { user } = req;

  if (!user) {
    throw new ApiError(401, "User not authenticated");
  }

  // //find the memberships where user is a member
  // //in order to do that we firstly have to fetch the user
  //where i'm not a creator
  const userData: IJoinedMembershipsUser | null = await User.findById(user._id)
    .populate({
      path: "joinedMemberships",
      select: "-joinRequests",
      populate: [
        {
          path: "createdBy",
          select: "username",
        },
        {
          path: "members",
          select: ["username"],
        },
      ],
    })
    .select("joinedMemberships");

  //find the wehere i'm not user

  if (!userData) {
    throw new ApiError(404, "User Not found.");
  }

  const memberships = userData.joinedMemberships.filter(
    (m) => m.createdBy._id != user._id.toString(),
  );

  return res
    .status(200)
    .json(new ApiResponse(200, "user Joined memberships fetched", memberships));
});

const getMembershipsByFollowing = asyncHandler(
  async (req: Request, res: Response) => {
    //abhi isme jo bhi users ko follow kara hain unhone create kare hue memberships ko fetch karna hain and display karna hain

    //pehele kise kise follow kara hain woh dekhna padega
    const userId = req.user._id;

    const following: FollowDocument[] = await Follow.find({
      follower: userId,
    }).select("profile");
    // console.log(following);
    // yeh array hain shayad se pura follwoing ids ka
    const followingIds = following.map((f) => f.profile);

    console.log(followingIds);
    //abhi memberships mein jaha jaha yeh ids hain waha waha se data uthao

    const memberships = await Membership.find({
      createdBy: { $in: followingIds },
    })
      .populate("createdBy", " email username")
      .populate({ path: "members", select: " [username] username" })
      .select("-__v -joinRequests");

    // agar following hain toh populate fuckin profiles
    return res.status(200).json(new ApiResponse(200, "yes", memberships));
  },
);

export {
  createMembership,
  getMembershipById,
  getAllMemberships,
  getMyMemberships,
  deleteMembership,
  joinMembership,
  leaveMembership,
  getMembershipsUserJoined,
  getMembershipsByFollowing,
};
