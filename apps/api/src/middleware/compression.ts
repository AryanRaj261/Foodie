import zlib from "node:zlib";
import type { NextFunction, Request, Response } from "express";

const MIN_COMPRESS_BYTES = 1024;
const COMPRESSIBLE_RE = /^(?:application\/json|text\/|application\/javascript|image\/svg\+xml)/i;

/**
 * Zero-dependency Brotli / Gzip response compression middleware using Node's
 * built-in `node:zlib`. Compresses JSON/text payloads >= 1 KB when the client
 * advertises `br` or `gzip` in `Accept-Encoding`.
 */
export function responseCompression(req: Request, res: Response, next: NextFunction) {
  if (req.method === "HEAD") return next();

  const accept = String(req.headers["accept-encoding"] || "");
  const encoding: "br" | "gzip" | null = accept.includes("br")
    ? "br"
    : accept.includes("gzip")
      ? "gzip"
      : null;

  if (!encoding) return next();

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (res.headersSent || res.getHeader("Content-Encoding")) {
      return originalJson(body);
    }

    const serialized = JSON.stringify(body);
    const rawBuf = Buffer.from(serialized, "utf8");
    res.vary("Accept-Encoding");

    if (rawBuf.length < MIN_COMPRESS_BYTES) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Length", rawBuf.length);
      return res.send(rawBuf);
    }

    const compressed =
      encoding === "br"
        ? zlib.brotliCompressSync(rawBuf, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
          })
        : zlib.gzipSync(rawBuf, { level: 6 });

    if (compressed.length >= rawBuf.length) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Length", rawBuf.length);
      return res.send(rawBuf);
    }

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Encoding", encoding);
    res.setHeader("Content-Length", compressed.length);
    return res.send(compressed);
  }) as Response["json"];

  // Also ensure Vary header is present for static/text responses when applicable.
  const originalSend = res.send.bind(res);
  res.send = ((body?: unknown) => {
    const ct = String(res.getHeader("Content-Type") || "");
    if (COMPRESSIBLE_RE.test(ct)) {
      res.vary("Accept-Encoding");
    }
    return originalSend(body);
  }) as Response["send"];

  return next();
}
