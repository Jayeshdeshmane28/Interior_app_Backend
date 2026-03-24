// import userModel from "../models/userModel.js"

// exports.sendOtp = async (req, res) => {
//   const { phone } = req.body

//   if (!phone) {
//     return res.status(400).json({ message: "Phone required" })
//   }

//   const otp = Math.floor(1000 + Math.random() * 9000)

//   console.log("OTP:", otp)

//   res.json({
//     message: "OTP sent",
//     otp
//   })
// }

// exports.verifyOtp = async (req, res) => {
//   const { phone } = req.body

//   let user = await userModel.findUserByPhone(phone)

//   if (!user) {
//     user = await userModel.createUser(phone)
//   }

//   res.json({
//     message: "Login successful",
//     user
//   })
// }

import prisma from "../config/prisma.js";

export const login = async (req, res) => {
  try {
    // const phone = req.user.phone_number;
    const phone = "9999999999";
    let user = await prisma.user.findUnique({
      where: { phone }
    });

    if (!user) {
      user = await prisma.user.create({
        data: { phone }
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};