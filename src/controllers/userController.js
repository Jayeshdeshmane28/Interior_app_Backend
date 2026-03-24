import prisma from "../config/prisma.js";

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { phone: req.user.phone_number }
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};