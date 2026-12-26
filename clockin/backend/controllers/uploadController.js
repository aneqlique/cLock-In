const { uploadPhoto } = require('../services/photoService');
const { HttpError } = require('../utils/http');

const uploadImages = async (req, res) => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.error('Cloudinary credentials are missing in .env');
    return res.status(500).json({ message: 'Image upload service not configured' });
  }
  if (!req.files?.length) throw new HttpError(400, 'No images provided');

  let images;
  try {
    images = await Promise.all(req.files.map((file) => uploadPhoto(file, req.user.id)));
  } catch (error) {
    console.error('Cloudinary upload failed:', error);
    return res.status(502).json({ message: "Couldn't upload the photos. Please try again." });
  }
  res.json({ images });
};

module.exports = { uploadImages };
