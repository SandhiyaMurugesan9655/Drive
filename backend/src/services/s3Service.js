const { s3Client, S3_BUCKET } = require('../config/aws');
const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand, CopyObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const uploadToS3 = async (key, buffer, contentType) => {
  const uploadParams = {
    Bucket: S3_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType
  };
  
  const command = new PutObjectCommand(uploadParams);
  await s3Client.send(command);
  return key;
};

const generatePresignedUrl = async (key, expiresIn = 3600) => {
  const command = new GetObjectCommand({
    Bucket: S3_BUCKET,
    Key: key
  });
  
  return await getSignedUrl(s3Client, command, { expiresIn });
};

const copyObjectInS3 = async (sourceKey, destinationKey) => {
  const copyParams = {
    Bucket: S3_BUCKET,
    CopySource: `${S3_BUCKET}/${sourceKey}`,
    Key: destinationKey
  };
  
  await s3Client.send(new CopyObjectCommand(copyParams));
};

const deleteObjectFromS3 = async (key) => {
  const deleteParams = {
    Bucket: S3_BUCKET,
    Key: key
  };
  
  await s3Client.send(new DeleteObjectCommand(deleteParams));
};

const checkObjectExists = async (key) => {
  try {
    await s3Client.send(new HeadObjectCommand({
      Bucket: S3_BUCKET,
      Key: key
    }));
    return true;
  } catch (error) {
    if (error.name === 'NotFound') {
      return false;
    }
    throw error;
  }
};

module.exports = {
  uploadToS3,
  generatePresignedUrl,
  copyObjectInS3,
  deleteObjectFromS3,
  checkObjectExists
};
