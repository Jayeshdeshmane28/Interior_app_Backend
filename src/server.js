import express from "express";
import cors from "cors";
import dotenv from "dotenv";
// import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import vendorRoutes from "./routes/vendorRoutes.js";
import userRoutes from "./routes/userRoutes.js";
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.send("backend is running");
});


app.use("/api/auth", authRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/users", userRoutes);


const startServer = async () => {
  // await connectDB();

  app.listen(PORT, () => {
    console.log(` Server is running on port ${PORT}`);
  });
};

startServer();