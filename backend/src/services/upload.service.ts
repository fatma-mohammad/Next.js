import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { AppError } from '../utils/response';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter(_, file, cb) {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new AppError('Only image files are allowed', 400));
    }
    cb(null, true);
  },
});

export async function uploadToCloudinary(buffer: Buffer, folder: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] },
      (err, result) => {
        if (err || !result) return reject(err || new Error('Upload failed'));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(url: string) {
  const parts = url.split('/');
  const file = parts[parts.length - 1];
  const publicId = file.split('.')[0];
  const folder = parts[parts.length - 2];
  await cloudinary.uploader.destroy(`${folder}/${publicId}`);
}
