import express from "express";
import { getProfile } from "../controllers/user/userController.js";
import { verifyJWT } from "../middleware/verifyJWT.js";

const router = express.Router();

router.get("/profile", verifyJWT, getProfile);

export default router;
