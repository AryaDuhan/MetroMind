import { S3Client, GetObjectCommand, PutObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";

// Cloudflare R2 is 100% S3-compatible and has $0 egress bandwidth charges
const accountId = process.env.R2_ACCOUNT_ID || "your_cloudflare_account_id";
const accessKeyId = process.env.R2_ACCESS_KEY_ID || "your_access_key";
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "your_secret_key";
export const r2BucketName = process.env.R2_BUCKET_NAME || "metromindbucket";

export const r2Client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId,
        secretAccessKey,
    },
});

/**
 * Fetch a dataset or model file from Cloudflare R2 bucket
 */
export async function getFileFromR2(key: string) {
    try {
        const command = new GetObjectCommand({
            Bucket: r2BucketName,
            Key: key,
        });
        const response = await r2Client.send(command);
        return response.Body;
    } catch (error) {
        console.error(`Error fetching ${key} from R2:`, error);
        throw error;
    }
}

/**
 * Upload a processed dataset or AI analytics JSON to Cloudflare R2 bucket
 */
export async function uploadToR2(key: string, body: Buffer | string | Uint8Array, contentType: string) {
    try {
        const command = new PutObjectCommand({
            Bucket: r2BucketName,
            Key: key,
            Body: body,
            ContentType: contentType,
        });
        const response = await r2Client.send(command);
        return response;
    } catch (error) {
        console.error(`Error uploading ${key} to R2:`, error);
        throw error;
    }
}

/**
 * List files available in the R2 bucket (e.g. dmrc_real_data.zip, train history kpd.xlsx)
 */
export async function listR2Files(prefix: string = "") {
    try {
        const command = new ListObjectsV2Command({
            Bucket: r2BucketName,
            Prefix: prefix,
        });
        const response = await r2Client.send(command);
        return response.Contents || [];
    } catch (error) {
        console.error("Error listing files from R2:", error);
        return [];
    }
}
