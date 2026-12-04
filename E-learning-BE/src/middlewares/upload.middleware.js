import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { uploadsDir } from '../config/paths.js';
import ApiError from '../utils/apiError.js';

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
});

const fileFilter = (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
        return cb(ApiError.badRequest('Thumbnail must be a JPG, PNG or WEBP image'));
    }
    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

export const uploadThumbnail = upload.single('thumbnail');