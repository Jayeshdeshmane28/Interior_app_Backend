import jwt from "jsonwebtoken";
import prisma from "../../config/prisma.js";
import { generateAccessToken, generateRefreshToken } from "../../utils/generateToken.js";

// POST /api/auth/login
// Flutter sends Firebase ID token → backend verifies → issues accessToken + refreshToken
export const userLogin = async (req, res) => {
  try {
    const { uid, phone_number, email, name, picture } = req.user;

    // Step 1: Try to find user by Firebase UID (normal returning user)
    let user = await prisma.user.findUnique({
      where: { firebaseUid: uid },
    });

    if (!user && phone_number) {
      // Step 2: Firebase UID not found — check if this phone already exists
      // (happens when user logged in before migrations were complete,
      //  or the same phone re-registered with a fresh Firebase account)
      user = await prisma.user.findUnique({
        where: { phone: phone_number },
      });

      if (user) {
        // Step 3a: Phone exists → update it with the correct Firebase UID
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            firebaseUid: uid,
            email: email || user.email,
            name: name || user.name,
            avatar: picture || user.avatar,
          },
        });
      }
    }

    if (!user) {
      // Step 3b: Completely new user — create fresh record
      user = await prisma.user.create({
        data: {
          firebaseUid: uid,
          phone: phone_number || null,
          email: email || null,
          name: name || null,
          avatar: picture || null,
        },
      });
    }

    const payload = { id: user.id, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Store refresh token in DB — allows logout and revocation
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    res.json({ success: true, accessToken, refreshToken, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/vendor/login
// React vendor app sends Firebase ID token → backend verifies → issues accessToken + refreshToken
export const vendorLogin = async (req, res) => {
  try {
    const { uid } = req.user;

    const vendor = await prisma.vendor.findUnique({
      where: { firebaseUid: uid },
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        isRegistered: false,
        message: "Vendor not registered. Please complete registration.",
      });
    }

    const payload = { id: vendor.id, role: "VENDOR" };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Store refresh token in DB — allows logout and revocation
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: { refreshToken },
    });

    res.json({ success: true, accessToken, refreshToken, vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/logout
// Clears refresh token from DB — invalidates the session server-side
export const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.json({ success: true, message: "Logged out" });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    } catch {
      // Token invalid or already expired — still treat as logged out
      return res.json({ success: true, message: "Logged out" });
    }

    if (decoded.role === "VENDOR") {
      await prisma.vendor.update({
        where: { id: decoded.id },
        data: { refreshToken: null },
      });
    } else {
      await prisma.user.update({
        where: { id: decoded.id },
        data: { refreshToken: null },
      });
    }

    res.json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    res.json({ success: true, message: "Logged out" });
  }
};
