import Fastify from "fastify";
import fs from "fs";
import path from "path";
import mime from "mime-types";
import fastifyStatic from "@fastify/static";
import { CONFIG } from "./config.js";

const app = Fastify({ logger: true });

app.register(fastifyStatic, {
  root: path.join(process.cwd(), "public"),
  prefix: "/"
});

function listFilesRecursively(dir, basePath = "") {
  const result = [];
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const relPath = path.join(basePath, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      result.push({
        name: file,
        type: "directory",
        path: relPath,
        children: listFilesRecursively(fullPath, relPath)
      });
    } else if (/\.(mp4|mkv|avi|mov|webm)$/i.test(file)) {
      result.push({ name: file, type: "file", path: relPath });
    }
  }
  return result;
}

app.get("/api/list", async (req, reply) => {
  try {
    const files = listFilesRecursively(CONFIG.ROOT_DIR);
    reply.send(files);
  } catch (err) {
    reply.status(500).send({ error: err.message });
  }
});

app.get("/api/video/*", async (req, reply) => {
  const filePath = req.params["*"];
  const fullPath = path.join(CONFIG.ROOT_DIR, filePath);
  if (!fs.existsSync(fullPath)) {
    reply.status(404).send("File not found");
    return;
  }
  const stat = fs.statSync(fullPath);
  const fileSize = stat.size;
  const range = req.headers.range;
  if (!range) {
    reply.header("Content-Length", fileSize);
    reply.header("Content-Type", mime.lookup(fullPath) || "video/mp4");
    const stream = fs.createReadStream(fullPath);
    return reply.send(stream);
  }
  const parts = range.replace(/bytes=/, "").split("-");
  const start = parseInt(parts[0], 10);
  const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
  const chunkSize = end - start + 1;
  reply.code(206);
  reply.header("Content-Range", `bytes ${start}-${end}/${fileSize}`);
  reply.header("Accept-Ranges", "bytes");
  reply.header("Content-Length", chunkSize);
  reply.header("Content-Type", mime.lookup(fullPath) || "video/mp4");
  const stream = fs.createReadStream(fullPath, { start, end });
  return reply.send(stream);
});

app.listen({ port: CONFIG.PORT, host: "0.0.0.0" })
  .then((address) => console.log(`🚀 Server running at ${address}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
