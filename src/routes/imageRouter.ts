import express,{Request,Response} from "express";
import Image from "../models/image";
const imageRouter = express.Router();

imageRouter.get("/",async(req:Request,res:Response) => {
  const allImages = await Image.find()
  res.send(allImages)
})


imageRouter.post("/",(req:Request,res:Response) => {
  const {ur} = req.body
})


  

export default imageRouter;
