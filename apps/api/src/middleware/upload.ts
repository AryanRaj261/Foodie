import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { Errors } from "../utils/errors";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

/**
 * Validates actual file magic bytes so renamed scripts/HTML files disguised as .jpg/.png are rejected.
 */
export function hasValidImageSignature(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return true;
  }
  // AVIF / ISOBMFF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") return true;
  }
  return false;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || ".bin";
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
  },
});

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 4,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(Errors.badRequest("Only JPEG, PNG, WEBP, and AVIF images up to 5 MB are allowed"));
    }
    return cb(null, true);
  },
});

export function verifyUploadedImageSignature(req: Request, _res: Response, next: NextFunction) {
  const file = req.file;
  if (!file) return next();
  try {
    const fd = fs.openSync(file.path, "r");
    const header = Buffer.alloc(16);
    fs.readSync(fd, header, 0, 16, 0);
    fs.closeSync(fd);

    if (!hasValidImageSignature(header)) {
      fs.unlinkSync(file.path);
      return next(Errors.badRequest("Uploaded file failed binary image signature validation"));
    }
    return next();
  } catch {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return next(Errors.badRequest("Could not validate uploaded image"));
  }
}

export const UPLOADS_PATH = UPLOAD_DIR;
