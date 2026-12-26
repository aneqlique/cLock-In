const cloudinary = require('../config/cloudinary');

const folderOf = (userId) => `clockin_tasks/${userId}`;

const uploadPhoto = (file, userId) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: folderOf(userId), resource_type: 'image' }, (error, result) =>
        error ? reject(error) : resolve(result.secure_url)
      )
      .end(file.buffer);
  });

// Everyone's photos have their own folder. Ones from before that aren't found, and stay.
const deletePhotosOf = async (userId) => {
  if (!process.env.CLOUDINARY_API_SECRET) return;
  try {
    // So many at a time, and `partial` says there are more
    for (let more = true; more; ) {
      const { partial, deleted } = await cloudinary.api.delete_resources_by_prefix(`${folderOf(userId)}/`);
      more = !!partial && Object.keys(deleted ?? {}).length > 0;
    }
  } catch (e) {
    // The account still has to go, so these are left to delete by hand
    console.error(`Couldn't delete the photos in ${folderOf(userId)}:`, e?.error?.message ?? e?.message);
  }
};

module.exports = { uploadPhoto, deletePhotosOf };
