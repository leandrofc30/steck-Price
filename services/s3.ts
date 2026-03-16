import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface S3Config {
    endpoint: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
    basePath?: string;
}

export const createS3Client = (config: S3Config) => {
    const cleanEndpoint = config.endpoint.replace(/^https?:\/\//, '');
    const endpoint = `https://${cleanEndpoint}`;
    
    return new S3Client({
        endpoint,
        region: config.region || 'us-east-1',
        credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
        },
        forcePathStyle: true,
    });
};

export const uploadToS3 = async (client: S3Client, bucket: string, key: string, file: File | Blob) => {
    const arrayBuffer = await file.arrayBuffer();
    const body = new Uint8Array(arrayBuffer);

    const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: (file as File).type || 'application/octet-stream',
    });
    return client.send(command);
};

export const listFromS3 = async (client: S3Client, bucket: string, prefix: string) => {
    const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        Delimiter: '/',
    });
    return client.send(command);
};

export const deleteFromS3 = async (client: S3Client, bucket: string, key: string) => {
    const command = new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
    });
    return client.send(command);
};

export const getS3SignedUrl = async (client: S3Client, bucket: string, key: string, expiresIn: number = 3600) => {
    const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
    });
    return getSignedUrl(client, command, { expiresIn });
};
