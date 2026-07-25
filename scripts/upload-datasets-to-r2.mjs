import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Manually parse .env.local without needing extra external dotenv library
const envPath = path.join(rootDir, '.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim().replace(/^['"]|['"]$/g, '');
            process.env[key] = value;
        }
    });
}

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const bucketName = process.env.R2_BUCKET_NAME || 'metromindbucket';

if (!accountId || !accessKeyId || !secretAccessKey) {
    console.error("❌ Error: Missing R2 credentials in .env.local!");
    process.exit(1);
}

const r2 = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId,
        secretAccessKey
    }
});

const filesToUpload = [
    { name: 'train history kpd1.1.25 to till date.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    { name: 'dmrc_real_data.zip', mime: 'application/zip' },
    { name: 'kmrl_real_data.zip', mime: 'application/zip' }
];

async function runUpload() {
    console.log(`🚀 Connecting to Cloudflare R2 Bucket: "${bucketName}"...\n`);

    for (const item of filesToUpload) {
        const filePath = path.join(rootDir, item.name);
        if (!fs.existsSync(filePath)) {
            console.warn(`⚠️ File not found locally, skipping: ${item.name}`);
            continue;
        }

        const fileStream = fs.createReadStream(filePath);
        const stats = fs.statSync(filePath);
        const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

        console.log(`⏳ Uploading "${item.name}" (${sizeMb} MB) to R2...`);
        try {
            await r2.send(new PutObjectCommand({
                Bucket: bucketName,
                Key: `datasets/${item.name}`,
                Body: fileStream,
                ContentType: item.mime
            }));
            console.log(`✅ Successfully stored in R2 at: datasets/${item.name}`);
        } catch (error) {
            console.error(`❌ Failed to upload ${item.name}:`, error.message || error);
        }
    }

    console.log(`\n🔍 Verifying stored files in bucket "${bucketName}"...`);
    try {
        const listed = await r2.send(new ListObjectsV2Command({
            Bucket: bucketName,
            Prefix: 'datasets/'
        }));
        if (listed.Contents && listed.Contents.length > 0) {
            console.log(`\n🎉 Verified files currently sitting in your Cloudflare R2 bucket:`);
            listed.Contents.forEach(file => {
                console.log(`  📦 ${file.Key} (${(file.Size / 1024).toFixed(2)} KB) - Last Modified: ${file.LastModified.toLocaleDateString()}`);
            });
        } else {
            console.log("No files found under 'datasets/' prefix.");
        }
    } catch (err) {
        console.error("❌ Error verifying files:", err.message);
    }

    console.log("\n🚀 All tasks completed! Your AI dashboard is ready to fetch these directly from R2.");
}

runUpload();
