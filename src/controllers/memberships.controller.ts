import mongoose, { HydratedDocument } from "mongoose";
import { Membership } from "../models/membership.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { IMembership } from "../types/membership.types";
import { User } from "../models/user.model";
import { Types } from "mongoose";
import { Request, Response } from "express";
import { Follow, FollowDocument } from "../models/follows.model";
import { Notification } from "../models/notifications.model";
import { AccesstokenPayload } from "../middlewares/auth.middleware";
import jwt from "jsonwebtoken";

const membershipStatusStage = (userId: mongoose.Types.ObjectId) => ({
  $addFields: {
    status: {
      $switch: {
        branches: [
          {
            case: {
              $eq: ["$createdBy", userId],
            },
            then: "owner",
          },
          {
            case: {
              $in: [userId, { $ifNull: ["$members", []] }],
            },
            then: "joined",
          },
          {
            case: {
              $in: [userId, { $ifNull: ["$joinRequests", []] }],
            },
            then: "requested",
          },
        ],
        default: "not_joined",
      },
    },
  },
});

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
  //verify the jwt

  const { id } = req.params;

  const membershipData = await Membership.findById(id)
    .populate("members", ["username"])
    .populate("createdBy", "username")
    .select("-joinRequests -__v");

  if (!membershipData) {
    throw new ApiError(404, "Membership with this id not found.");
  }
  //token check karo
  const token =
    (await req.cookies?.accessToken) ||
    req.header("Authorization")?.replace("Bearer ", "");

  if (token) {
    //agar mil gaya toh decode karke user le lo
    const decodedJwt: AccesstokenPayload = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET!,
    ) as AccesstokenPayload;

    const user = await User.findById(decodedJwt._id).select(
      "-password -refreshToken",
    );
    // console.log(user);
    //user aagya toh check karo follow kara hain ki nahi

    const isFollowing = await Follow.exists({
      profile: membershipData.createdBy._id,
      follower: user?._id,
    });

    return res.status(200).json(
      new ApiResponse(200, "Membership Feteched Successfull", {
        ...membershipData.toObject(),
        isFollowing: isFollowing ? true : false,
      }),
    );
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
    .sort({ createdAt: -1 });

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

const getAllMembershipsAuthenticated = asyncHandler(async (req, res) => {
  /*
  what is this function doing ..
  it is gathering the membership data
  with the status

  */

  const userId = req.user._id;

  // const allMemberships = await Membership.find()
  //   .populate("members", ["username"])
  //   .populate("createdBy", ["username"])
  //   .select(" -__v")
  //   .sort({ createdAt: -1 });

  // sare memberships lena hain
  // uske andar created by ko populate karna hain ..
  // with that members ko bhi populate karna hain
  // status check karna hain
  //and present karna hain .. thats
  const allMembershipsWithStatus = await Membership.aggregate([
    {
      $match: {
        createdBy: { $ne: userId },
      },
    },
    membershipStatusStage(userId),
    {
      $lookup: {
        from: "users",
        localField: "createdBy",
        foreignField: "_id",
        as: "createdBy",
        pipeline: [
          {
            $project: {
              username: 1,
            },
          },
        ],
      },
    },
    { $unwind: "$createdBy" },
    {
      $lookup: {
        from: "users",
        localField: "members",
        foreignField: "_id",
        as: "members",
        pipeline: [
          {
            $project: {
              username: 1,
            },
          },
        ],
      },
    },
    { $project: { joinRequests: 0, __v: 0 } },
    { $sort: { createdAt: -1 } },
  ]);

  // console.log(allMembershipsWithStatus);
  if (!allMembershipsWithStatus) {
    throw new ApiError(500, "Failed To Fetch All Memberships");
  }

  // console.log("number of memberships fetched " , allMemberships.length)
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "All memberships fetched successfully.",
        allMembershipsWithStatus,
      ),
    );
});

const getMyMemberships = asyncHandler(async (req, res) => {
  // yeh function user ne create kare hue memberships ko fetch karke return krta hain ...
  const userId = req.user._id;

  const myMemberships = await Membership.find({
    createdBy: new Types.ObjectId(userId),
  })
    .populate("members", "username")
    .populate("createdBy", "username")
    .lean();

  if (myMemberships.length === 0) {
    throw new ApiError(404, "Memberships not found.");
  }

  const myMembershipsWithStatus = await Membership.aggregate([
    {
      $match: {
        createdBy: userId,
      },
    },
    membershipStatusStage(userId),
    //abhi bs members ko and created by ko populate karna baaki hain
    {
      $lookup: {
        from: "users",
        localField: "createdBy",
        foreignField: "_id",
        as: "createdBy",
        pipeline: [{ $project: { username: 1 } }],
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "members",
        foreignField: "_id",
        as: "members",
        pipeline: [{ $project: { username: 1 } }],
      },
    },
    //abhi bs jo jo jo uncessesary nahi hain usko nikalna hain
    { $project: { joinRequests: 0, __v: 0 } },
    { $unwind: "$createdBy" },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Your memberships fetched successfully",
        myMembershipsWithStatus,
      ),
    );
});
{
}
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

const requestToJoin = asyncHandler(async (req, res) => {
  //how can someone join the membership
  //user should be authorized
  //user is not already joined
  //user cannot be author //if he is author then he is already member

  const userId = req.user._id;
  const { id: membershipId } = req.params;

  const membership =
    await Membership.findById(membershipId).select("+joinRequests");

  if (!membership) {
    throw new ApiError(404, "Membership Not found.");
  }

  const ifUserAlreadyRequested = membership.joinRequests.some((memberId) =>
    memberId.equals(userId),
  );

  if (ifUserAlreadyRequested) {
    throw new ApiError(409, "Already Requested.");
  }

  const updatedMembership = await Membership.findByIdAndUpdate(
    membershipId,
    {
      $addToSet: { joinRequests: userId },
    },
    { new: true },
  )
    .populate("createdBy", "username")
    .populate("members", "username")
    .select("+joinRequests");

  const status = updatedMembership?.joinRequests.includes(userId);
  if (!updatedMembership) {
    throw new ApiError(404, "Membership Updation failed");
  }
  //now isme mujhe
  // console.log("printing updated membership ", updatedMembership);

  //create a notification and to send it to the author that user wants to join the membership
  const notification = await Notification.create({
    receiver: membership.createdBy,
    actor: userId,
    entityType: "joinRequest",
    entity: membership._id,
    status: "pending",
  });

  if (!notification) {
    throw new ApiError(403, "Failed to generate notification.");
  }

  return res.status(200).json(
    new ApiResponse(200, "Membership requested Successfully.", {
      updatedMembership: {
        ...updatedMembership.toObject(), // agar mongoose document hai
        status: status ? "requested" : "not_joined",
      },
    }),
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

  //go to memberships data
  //find the memberships which is having the userid as id in members array
  //not created by user._id
  //return the array of memberships

  const memberships = await Membership.find({
    members: user._id,
    createdBy: { $ne: user._id },
  })
    .populate("createdBy", "username")
    .populate("members", ["username"]);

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

//get memberships under approval
const getMembershipsRequested = asyncHandler(
  async (req: Request, res: Response) => {
    //get the userid
    const userId = req.user._id;

    //get the membership
    //search for the memberships containing userid in joinRequests array
    // const underApprovalMemberships = await Membership.find({
    //   joinRequests: userId,
    // })
    //   .populate("createdBy", "username")
    //   .populate("members", "username");

    //find the memberships user requested
    const underApprovalMemberships = await Membership.aggregate([
      {
        $match: {
          joinRequests: userId,
        },
      },
      membershipStatusStage(userId),
      {
        $lookup: {
          from: "users",
          localField: "createdBy",
          foreignField: "_id",
          as: "createdBy",
          pipeline: [{ $project: { username: 1 } }],
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "members",
          foreignField: "_id",
          as: "members",
          pipeline: [{ $project: { username: 1 } }],
        },
      },
      { $unwind: "$createdBy" },
      { $project: { joinRequests: 0, __v: 0 } },
    ]);

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Membership Under approval fetched successfully.",
          underApprovalMemberships,
        ),
      );
  },
);

const removeRequest = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;
  //remove the userid from the joinRequests
  const membership = await Membership.findById(id).select("+joinRequests");
  if (!membership) {
    throw new ApiError(404, "Membership not found");
  }

  const isRequested = membership.joinRequests.some((id) => id.equals(userId));

  if (!isRequested) {
    throw new ApiError(404, "Not requested");
  }

  //find the membership by id
  const updatedMembership = await Membership.findByIdAndUpdate(
    id,
    {
      $pull: { joinRequests: userId },
    },
    { new: true },
  )
    .select("+joinRequests")
    .populate("members", "username")
    .populate("createdBy", "username");

  if (!updatedMembership) {
    throw new ApiError(404, "membership not updated");
  }
  const status = updatedMembership.joinRequests.includes(userId);
  //if the status is true then its reqwuested else not noined
  //remove the notification
  const deletedNotification = await Notification.findOneAndDelete({
    entity: id,
    actor: userId,
    entityType: "Membership",
    receiver: updatedMembership.createdBy,
  });

  console.log(deletedNotification);
  return res.status(200).json(
    new ApiResponse(200, "join request removed successfully", {
      ...updatedMembership?.toObject(),
      status: status ? "requested" : "not_joined",
    }),
  );
});

const acceptRequest = asyncHandler(async (req, res) => {
  /*
  rewquest acdept karni hain toh
  membership id leni padegi
  userid toh verifyJWT se ajayega
  uske baad abhi bs kuch checks verify karne hain
  like already member hain kya
  aur kya ho sakta dekha jayega
  */

  const session = await mongoose.startSession();

  try {
    session.startTransaction();
    const userId = req.user._id;
    //membership id fetch karo
    const { membershipId, joinerId } = req.body;

    //abhi jo banda hain jisko join karwana hain uski id bhi lagegi
    //body se utha lenge ...

    if (!membershipId || !joinerId) {
      throw new ApiError(
        400,
        "Provide required fields: MembershipId, JoinerId",
      );
    }

    console.log(membershipId, joinerId);
    // user jo hain woh membership ka owner hain ki nahi woh check karo
    //uske liye pehele membership ko fetch karna padega
    //user exist karta hain ki nahi woh check karo
    const membership = await Membership.findById(membershipId)
      .select("+joinRequests")
      .session(session);

    if (!membership) throw new ApiError(404, "Membership Not found.");

    if (!membership.createdBy.equals(userId))
      throw new ApiError(401, "uhm being smart dumbo i'm your daddy");

    //check if joiner user exists or not
    const userExists = await User.exists({ _id: joinerId }).session(session);
    if (!userExists)
      throw new ApiError(
        404,
        "Pehele valid user toh ban ja laude baadmein ban jaana member",
      );

    //chalo abhi pata chal gaya .. ki membership bhi exist karti hain
    // jo owner hain wahi request kar rha hain ..
    // jo joiner hain woh ek user bhi hain

    //lets check ko woh already member toh nahi hain
    //requested mein se hatana padega

    const alreadyJoined = membership.members.some((id) => id.equals(joinerId));

    if (alreadyJoined)
      throw new ApiError(
        409,
        "already member hain bhadwe tu, abhi kya gand mein ghusega.",
      );

    //joinRequest bhi check karo ekbar
    const joinReqExist = membership.joinRequests.some((id) =>
      id.equals(joinerId),
    );

    if (!joinReqExist)
      throw new ApiError(400, "pehele join request toh bhejo yar");
    //sab hogya abhi .. final operation

    membership.joinRequests.pull(joinerId);

    membership.members.push(joinerId);
    // membership.capacity -= 1;
    await membership.save({ session });

    //notification create karna hoga .. to let the joiner knows that his request is accpeted
    const modifiedNotification = await Notification.findOneAndUpdate(
      {
        actor: joinerId,
        receiver: userId,
        entity: membershipId,
        entityType: "Membership",
      },
      { status: "approved" },
      { session },
    );

    const approvedNotification = await Notification.create(
      [
        {
          actor: userId,
          entity: membershipId,
          entityType: "approvedRequest",
          status: "accepted",
          receiver: joinerId,
        },
      ],
      { session },
    );

    // await approvedNotification.save();
    //abhi finally sab hogya hain toh commit karo transaction ko ki hogya sab karke

    await session.commitTransaction();
    //and response bhejne ke liye ready ..
    return res
      .status(200)
      .json(new ApiResponse(200, "Request Accepted successfully", null));
  } catch (error) {
    //agar kuch fail hogya toh sesion jaha se chalu hua tha waah tak ke sare operation revert ho jayenge

    await session.abortTransaction();
  } finally {
    await session.endSession();
  }
});

const rejectRequest = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const { membershipId, joinerId } = req.body;

  if (!membershipId || !joinerId)
    throw new ApiError(400, "Provide necessory fields");

  const membership =
    await Membership.findById(membershipId).select("+joinRequests");
  if (!membership) throw new ApiError(404, "Membership not found");

  //check if the user is a admin or not
  if (!membership.createdBy.equals(userId))
    throw new ApiError(400, "you are not an admin");

  //check if userid is in join Requests
  const ifJoinRequestExist = membership.joinRequests.some((id) =>
    id.equals(joinerId),
  );
  if (!ifJoinRequestExist) throw new ApiError(404, "No join request exists");

  //remove the request
  membership.joinRequests.pull(joinerId);
  //save the docuement
  await membership.save();

  //remove the notification
  const removedNotification = await Notification.findOneAndDelete({
    actor: joinerId,
    receiver: userId,
    entityType: "Membership",
    entity: membershipId,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "joinRequest rejected successfully", null));
});

export {
  createMembership,
  getMembershipById,
  getAllMemberships,
  getMyMemberships,
  deleteMembership,
  requestToJoin,
  leaveMembership,
  getMembershipsUserJoined,
  getMembershipsByFollowing,
  getMembershipsRequested,
  getAllMembershipsAuthenticated,
  removeRequest,
  acceptRequest,
  rejectRequest,
};
