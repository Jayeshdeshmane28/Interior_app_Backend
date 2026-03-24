import express from "express";
import { registerVendor } from "../controllers/vendorController.js";
import { verifyFirebaseToken } from "../middleware/firebaseAuth.js";

const router = express.Router();

// router.post("/register", verifyFirebaseToken, registerVendor);
router.post("/register", registerVendor);

export default router;