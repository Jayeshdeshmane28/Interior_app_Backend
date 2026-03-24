import prisma from "../config/prisma.js";

export const createVendor = async (userId, data) => {
  return prisma.vendor.create({
    data: {
      userId,
      ...data
    }
  });
};