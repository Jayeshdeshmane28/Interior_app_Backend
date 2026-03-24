import prisma from "../config/prisma.js";

export const registerVendor = async (req, res) => {
  try {
    // const userId = req.user.uid;
    const user = await prisma.user.findFirst();
    const userId = user.id;

    const existing = await prisma.vendor.findUnique({
      where: { userId }
    });

    if (existing) {
      return res.status(400).json({ message: "Vendor already exists" });
    }

    const vendor = await prisma.vendor.create({
      data: {
        userId,
        ...req.body
      }
    });

    await prisma.user.update({
      where: { id: userId },
      data: { role: "VENDOR" }
    });

    res.json({ success: true, vendor });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};