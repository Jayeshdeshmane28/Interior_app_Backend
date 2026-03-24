import express from "express";
import { login } from "../controllers/authController.js";
import { verifyFirebaseToken } from "../middleware/firebaseAuth.js";

const router = express.Router();

// router.post("/login", verifyFirebaseToken, login);
router.post("/login", login);

export default router;