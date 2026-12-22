import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export function createStorage(config) {
  if (config.storageDriver === "r2") {
    const client = new S3Client({
      region: "auto",
      endpoint: `https://${config.r2.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.r2.accessKeyId,
        secretAccessKey: config.r2.secretAccessKey,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    const Bucket = config.r2.bucket;
    return {
      async put(key, buffer) {
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key: key,
            Body: buffer,
            ContentType: "image/webp",
          }),
        );
      },
      async get(key) {
        const result = await client.send(
          new GetObjectCommand({ Bucket, Key: key }),
        );
        return Buffer.from(await result.Body.transformToByteArray());
      },
      async delete(key) {
        await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
      },
    };
  }
  const file = (key) => {
    if (!/^families\/[A-Za-z0-9_-]+\/[a-f0-9-]+\.webp$/.test(key))
      throw new Error("Clé de stockage invalide.");
    return path.join(config.localDir, key);
  };
  return {
    async put(key, buffer) {
      const location = file(key);
      await mkdir(path.dirname(location), { recursive: true, mode: 0o700 });
      await writeFile(location, buffer, { mode: 0o600 });
    },
    async get(key) {
      return readFile(file(key));
    },
    async delete(key) {
      await unlink(file(key)).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
    },
  };
}
