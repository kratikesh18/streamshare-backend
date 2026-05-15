import { Router } from "express";
import {
  createMembership,
  deleteMembership,
  getAllMemberships,
  getMembershipById,
  getMembershipsByFollowing,
  getMembershipsUserJoined,
  getMyMemberships,
  joinMembership,
  leaveMembership,
} from "../controllers/memberships.controller";
import { verifyJWT } from "../middlewares/auth.middleware";

const router = Router();

router.route("/").post(verifyJWT, createMembership);
router.route("/").get(getAllMemberships);

router.route("/myMemberships").get(verifyJWT, getMyMemberships);

router.route("/joinedMemberships").get(verifyJWT, getMembershipsUserJoined);

router.route("/feed").get(verifyJWT, getMembershipsByFollowing);

router.route("/:id").get(getMembershipById);

router.route("/:id").delete(verifyJWT, deleteMembership);
router.route("/join/:id").post(verifyJWT, joinMembership);
router.route("/leave/:id").post(verifyJWT, leaveMembership);

export { router as membershipRouter };
