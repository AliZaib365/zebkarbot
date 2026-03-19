import mongoose, { Schema, Document } from "mongoose";

export interface IImage extends Document {
  filename: string;
  url: string;
  uploadedAt: Date;
}

const ImageSchema = new Schema<IImage>({
  filename: { type: String, required: true },
  url: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const Image = mongoose.model<IImage>("Image", ImageSchema);
export default Image;
