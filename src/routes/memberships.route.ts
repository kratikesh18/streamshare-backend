import { Router } from "express";
import {
  acceptRequest,
  createMembership,
  deleteMembership,
  getAllMemberships,
  getAllMembershipsAuthenticated,
  getMembershipById,
  getMembershipsByFollowing,
  getMembershipsRequested,
  getMembershipsUserJoined,
  getMyMemberships,
  leaveMembership,
  rejectRequest,
  removeRequest,
  requestToJoin,
} from "../controllers/memberships.controller";
import { verifyJWT } from "../middlewares/auth.middleware";

const router = Router();

router.route("/").post(verifyJWT, createMembership);
router.route("/").get(getAllMemberships);
router.route("/authenticated").get(verifyJWT, getAllMembershipsAuthenticated);
router.route("/myMemberships").get(verifyJWT, getMyMemberships);

router.route("/joinedMemberships").get(verifyJWT, getMembershipsUserJoined);
router.route("/underApproval").get(verifyJWT, getMembershipsRequested);
router.route("/feed").get(verifyJWT, getMembershipsByFollowing);

router.route("/acceptRequest").post(verifyJWT, acceptRequest);
router.route("/rejectRequest").post(verifyJWT, rejectRequest);


router.route("/:id").get(getMembershipById);
router.route("/:id").delete(verifyJWT, deleteMembership);
router.route("/join/:id").post(verifyJWT, requestToJoin);
router.route("/leave/:id").post(verifyJWT, leaveMembership);
router.route("/cancelRequest/:id").post(verifyJWT, removeRequest);
export { router as membershipRouter };
