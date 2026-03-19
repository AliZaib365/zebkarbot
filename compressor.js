import fs from "fs";
import archiver from "archiver";
function compressFile(filePath) {

    const fileName = filePath.split("/").pop();
    const zipName = fileName.split(".")[0] + ".zip";

    const output = fs.createWriteStream(zipName);
    const archive = archiver("zip", { zlib: { level: 9 } });

    archive.on("error", function (err) {
        throw err;
    });

    output.on("close", function () {
        console.log(`File compressed successfully: ${zipName}`);
    });

    archive.pipe(output);
    archive.file(filePath, { name: fileName });
    archive.finalize();
}

compressFile("bot.js/file.js");
