import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware";
import {
  followUser,
  getFollowingList,
  getFollowingStatus,
  unfollowUser,
} from "../controllers/follow.controller";

const router = Router();

router.route("/getFollowingList").get(verifyJWT, getFollowingList);

router.route("/:userId").post(verifyJWT, followUser);
router.route("/:userId").delete(verifyJWT, unfollowUser);
router.route("/isFollowing/:id").get(verifyJWT, getFollowingStatus);

export { router as followRouter };
