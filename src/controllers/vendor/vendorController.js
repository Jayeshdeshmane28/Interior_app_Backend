import prisma from "../../config/prisma.js";

// POST /api/vendors/register
// Creates a new Vendor account linked to the Firebase UID
// Required body: name, companyName, phone, city
export const registerVendor = async (req, res) => {
  try {
    const { uid } = req.user;
  console.log("❌ Vendor already exists");
    const existing = await prisma.vendor.findUnique({
      where: { firebaseUid: uid },
    });

    if (existing) {
      return res.status(400).json({ message: "Vendor already registered." });
    }

    const vendor = await prisma.vendor.create({
      data: {
        firebaseUid: uid,
        ...req.body,
      },
    });

    res.json({ success: true, vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
