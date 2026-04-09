import mongoose, { HydratedDocument } from "mongoose";
import { Membership } from "../models/membership.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { IMembership } from "../types/membership.types";
import { User } from "../models/user.model";
import { Types } from "mongoose";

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

  const membershipData = await Membership.findById(id).populate("members", [
    "name",
  ]);
  // .populate("createdBy", "name");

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
    .populate("members", ["name"])
    .populate("createdBy", ["name"]);

  if (!allMemberships) {
    throw new ApiError(500, "Failed To Fetch All Memberships");
  }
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

  const myMemberships = await Membership.find({
    // createdBy: `${userId}`,
    createdBy: new Types.ObjectId(userId),
  })
    .populate("members", "name")
    .populate("createdBy", "name")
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
    "name",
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

  // const userIdProper = new mongoose.Schema.Types.ObjectId(userId);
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
  



  //TODO: Add transactional here
  //we have to update both user and membership details

  await User.findByIdAndUpdate(userId, {
    $addToSet: { joinedMemberships: membershipId },
  });

  const updatedMembership = await Membership.findByIdAndUpdate(
    membershipId,
    {
      $addToSet: { members: userId },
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

export {
  createMembership,
  getMembershipById,
  getAllMemberships,
  getMyMemberships,
  deleteMembership,
  joinMembership,
  leaveMembership,
};
