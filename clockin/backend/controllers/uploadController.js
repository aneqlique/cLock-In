const cloudinary = require('../config/cloudinary');
const { HttpError } = require('../utils/http');

const uploadOne = (file) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'clockin_tasks', resource_type: 'image' }, (error, result) =>
        error ? reject(error) : resolve(result.secure_url)
      )
      .end(file.buffer);
  });

const uploadImages = async (req, res) => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.error('Cloudinary credentials are missing in .env');
    return res.status(500).json({ message: 'Image upload service not configured' });
  }
  if (!req.files?.length) throw new HttpError(400, 'No images provided');

  let images;
  try {
    images = await Promise.all(req.files.map(uploadOne));
  } catch (error) {
    console.error('Cloudinary upload failed:', error);
    return res.status(502).json({ message: "Couldn't upload the photos. Please try again." });
  }
  res.json({ images });
};

module.exports = { uploadImages };
