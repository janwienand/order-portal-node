import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { requireLogin } from '../middleware';

const router = Router();
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

router.get('/download', requireLogin, (req, res) => {
  const file = req.query.file as string;
  
  // Validate that file parameter exists and is a string
  if (!file || typeof file !== 'string') {
    res.status(400).send('Invalid file parameter');
    return;
  }
  
  // Remove any path traversal sequences and normalize
  const sanitizedFile = path.basename(file);
  
  // Construct the full path
  const filePath = path.join(uploadsDir, sanitizedFile);
  
  // Verify the resolved path is still within uploadsDir
  const resolvedPath = path.resolve(filePath);
  const resolvedUploadsDir = path.resolve(uploadsDir);
  
  if (!resolvedPath.startsWith(resolvedUploadsDir + path.sep)) {
    res.status(403).send('Access denied');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.status(404).send('File not found');
      return;
    }
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizedFile}"`);
    res.send(data);
  });
});

export default router;
