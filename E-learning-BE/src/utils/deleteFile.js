import fs from 'fs/promises';
import path from 'path';
import { uploadsDir } from '../config/paths.js';

const deleteUploadedFile = async (publicPath) => {
    if (!publicPath) return;
    const filePath = path.join(uploadsDir, path.basename(publicPath));
    try {
        await fs.unlink(filePath);
    } catch (err) {
        if (err.code !== 'ENOENT') console.error('Could not delete file:', err.message);
    }
};

export default deleteUploadedFile;