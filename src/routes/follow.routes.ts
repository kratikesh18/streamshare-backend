import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware";
import {
  followUser,
  getFollowingList,
  unfollowUser,
} from "../controllers/follow.controller";

const router = Router();

router.route("/getFollowingList").get(verifyJWT, getFollowingList);

router.post("/:userId", verifyJWT, followUser);
router.delete("/:userId", verifyJWT, unfollowUser);
export { router as followRouter };
