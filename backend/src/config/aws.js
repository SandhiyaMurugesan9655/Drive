const { S3Client } = require('@aws-sdk/client-s3');

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const S3_BUCKET = process.env.S3_BUCKET_NAME || 'Santhiyadrive';

module.exports = { s3Client, S3_BUCKET };
