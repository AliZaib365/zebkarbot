import fs from "fs";
import axios from "axios";
import ffmpegPath from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";
import path from "path";

const file = fs.readdirSync("./image");
console.log(file, "images file  data  is coming");

const response = await axios.get("https://zebkar.com/api/products");
const data = response.data;
let arr = {};

data.map((product) => {
  const imageTitle = file.find(
    (f) => f.includes(product.title) && f.toLowerCase().includes("parent"),
  );
  const othersImages = file.filter(
    (f) => f.includes(product.title) && f !== imageTitle,
  );

  console.log(othersImages, "other images are coming");
  if (imageTitle) {
    arr[product.title] = {
      baseImage: imageTitle,
      othersImages: othersImages,
    };
    console.log(`${product.title}  is found in this array`);
  } else {
    console.log(`${product.title}  is not found in this array`);
  }
});

const arr1 = Object.values(arr);
fs.writeFileSync("./found.json", JSON.stringify(arr1));

ffmpeg.setFfmpegPath(ffmpegPath);

const images = JSON.parse(fs.readFileSync("./found.json", "utf-8"));

const compressed = "./compressed";
if (!fs.existsSync(compressed)) fs.mkdirSync(compressed);

images.forEach((item) => {
  compress(item.baseImage);
  if (item.othersImages && item.othersImages.length > 0) {
    item.othersImages.forEach(compress);
  }
});

function compress(image) {
  const inputPath = path.join("./image", image);

  if (!fs.existsSync(inputPath)) {
    console.log("File not found:", inputPath);
    return;
  }

  const safeName = image.replace(/\s/g, "_");

  if (!/\.(jpg|png|jpeg|webp)$/i.test(safeName)) return;

  const outputPath = path.join(compressed, safeName);

  const stats = fs.statSync(inputPath);
  let scaleFilter = "scale='min(800,iw)':-2";

  if (stats.size < 20 * 1024) {
    scaleFilter = "scale=iw/2:-2";
  }

  ffmpeg(inputPath)
    .outputOptions(["-q:v 5"])
    .videoFilters(scaleFilter)
    .save(outputPath)
    .on("end", () => console.log("Compressed:", safeName))
    .on("error", (err) => console.error("Error:", err.message));
}
