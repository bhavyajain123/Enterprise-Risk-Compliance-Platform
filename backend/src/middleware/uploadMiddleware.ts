import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const uploadDirectory = path.resolve(process.cwd(),"uploads","documents");
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
};
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const storedName = `${crypto.randomUUID()}${extension}`;

    callback(null, storedName);
  }
});

const fileFilter: multer.Options["fileFilter"] = (_req,file,callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const expectedMimeType = allowedTypes[extension];

  if (!expectedMimeType || file.mimetype !== expectedMimeType) {
    return callback(new Error("Only PDF, DOCX and XLSX files are allowed"));
  }
  callback(null, true);
};

const upload = multer({storage,fileFilter,
limits: {fileSize: 10 * 1024 * 1024, files: 1}
});

export default upload;