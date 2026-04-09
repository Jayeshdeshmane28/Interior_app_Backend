    import express from "express";
    import { userLogin, vendorLogin, logout } from "../controllers/auth/authController.js";
    import { refreshAccessToken } from "../controllers/auth/refreshController.js";
    import { verifyFirebaseToken } from "../middleware/firebaseAuth.js";

    const router = express.Router();

    // Flutter mobile app — User login / auto-register

    router.post("/login", verifyFirebaseToken, userLogin);

    // React vendor web app — Vendor login
    router.post("/vendor/login", verifyFirebaseToken, vendorLogin);

    // Silent token refresh — no middleware, refreshToken in body
    router.post("/refresh", refreshAccessToken);

    // Logout — clears refreshToken from DB, invalidates session
    router.post("/logout", logout);

    export default router;
