// import ffmpegPath from "ffmpeg-static";
// import ffmpeg from "fluent-ffmpeg";
// import fs from "fs";
// import path from "path";

// ffmpeg.setFfmpegPath(ffmpegPath);

// const images = JSON.parse(fs.readFileSync("./found.json", "utf-8"));

// const compressed = "./compressed";
// if (!fs.existsSync(compressed)) fs.mkdirSync(compressed);

// images.forEach((item) => {
//   compress(item.baseImage);
//   if (item.othersImages && item.othersImages.length > 0) {
//     item.othersImages.forEach(compress);
//   }
// });

// function compress(image) {
//   const inputPath = path.join("./image", image);

//   if (!fs.existsSync(inputPath)) {
//     console.log("File not found:", inputPath);
//     return;
//   }

//   const safeName = image.replace(/\s/g, "_");

//   if (!/\.(jpg|png|jpeg|webp)$/i.test(safeName)) return;

//   const outputPath = path.join(compressed, safeName);

//   const stats = fs.statSync(inputPath);
//   let scaleFilter = "scale='min(800,iw)':-2";

//   if (stats.size < 20 * 1024) {
//     scaleFilter = "scale=iw/2:-2";
//   }

//   ffmpeg(inputPath)
//     .outputOptions(["-q:v 5"])
//     .videoFilters(scaleFilter)
//     .save(outputPath)
//     .on("end", () => console.log("Compressed:", safeName))
//     .on("error", (err) => console.error("Error:", err.message));
// }
