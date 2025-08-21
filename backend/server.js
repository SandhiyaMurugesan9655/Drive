require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`S3 Bucket: ${process.env.S3_BUCKET_NAME || 'Santhiyadrive'}`);
  console.log(`AWS Region: ${process.env.AWS_REGION || 'ap-south-1'}`);
  console.log('Using AWS CLI configured credentials');
});
