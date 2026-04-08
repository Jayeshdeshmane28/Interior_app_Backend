import express from "express";
import { registerVendor } from "../controllers/vendor/vendorController.js";
import { verifyFirebaseToken } from "../middleware/firebaseAuth.js";

const router = express.Router();

// Register uses Firebase token — vendor has no JWT yet at this point
router.post("/register", verifyFirebaseToken, registerVendor);

export default router;
