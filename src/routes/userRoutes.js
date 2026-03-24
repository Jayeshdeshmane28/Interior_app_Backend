import express from "express";
import { getProfile } from "../controllers/userController.js";
import { verifyFirebaseToken } from "../middleware/firebaseAuth.js";

const router = express.Router();

// router.get("/profile", verifyFirebaseToken, getProfile);
router.get("/profile", getProfile);

export default router;