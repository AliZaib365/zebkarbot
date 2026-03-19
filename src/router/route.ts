import express from "express";
import imageRouter from "../routes/imageRouter";

const router = express.Router()



router.use("/images",imageRouter)





export default router