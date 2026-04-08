import jwt from "jsonwebtoken";
import prisma from "../../config/prisma.js";
import { generateAccessToken } from "../../utils/generateToken.js";

// POST /api/auth/refresh
// Body: { "refreshToken": "..." }
export const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    // Step 1 — verify JWT signature and expiry
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    } catch {
      return res.status(401).json({ message: "Refresh token expired or invalid. Please login again." });
    }

    // Step 2 — check token matches what is stored in DB (revocation check)
    let record;
    if (decoded.role === "VENDOR") {
      record = await prisma.vendor.findUnique({ where: { id: decoded.id } });
    } else {
      record = await prisma.user.findUnique({ where: { id: decoded.id } });
    }

    if (!record || record.refreshToken !== refreshToken) {
      return res.status(401).json({ message: "Session revoked. Please login again." });
    }

    // Step 3 — issue new access token
    const newAccessToken = generateAccessToken({ id: decoded.id, role: decoded.role });

    res.json({ success: true, accessToken: newAccessToken });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
