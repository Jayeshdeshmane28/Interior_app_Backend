const prisma = require("../config/prisma")

exports.findUserByPhone = async (phone) => {
  return await prisma.user.findUnique({
    where: { phone }
  })
}

exports.createUser = async (phone) => {
  return await prisma.user.create({
    data: { phone }
  })
}