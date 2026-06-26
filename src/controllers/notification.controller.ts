import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { Notification } from "../models/notifications.model";
import { ApiError } from "../utils/ApiError";

const getUnreadNotification = asyncHandler(
  async (req: Request, res: Response) => {
    //get the userid to we finding the notifications
    // const userId = new Schema.Types.ObjectId(req.user._id.toString());
    const userId = req.user._id;

    if (!userId) {
      throw new ApiError(404, "userId not found");
    }

    //get the notifications containing the userid where status is unread
    const notifications = await Notification.find({
      receiver: userId,
    })
      .populate("actor", "username")
      .populate("entity", "plan platform")
      .sort({ createdAt: -1 });

    //updateMany to make them unread
    await Notification.updateMany(
      {
        receiver: userId,
        isUnRead: true,
      },
      {
        $set: {
          isUnRead: false,
        },
      },
    );

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Notifications Fetched Sucessfully",
          notifications,
        ),
      );
  },
);

export { getUnreadNotification };
