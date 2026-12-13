import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';

const UPLOAD_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), 'talentmirror-uploads')
  : path.resolve(process.cwd(), 'uploads');
const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_SPREADSHEET_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const ALLOWED_SHEET_EXTENSIONS = new Set(['.csv', '.xlsx', '.xls']);

const documentStorage = multer.diskStorage({
  destination: (req: Request, _file, cb) => {
    const orgId = req.auth?.user.organizationId.toString() || 'unscoped';
    const targetDir = path.join(UPLOAD_ROOT, orgId);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

function documentFileFilter(_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_DOC_EXTENSIONS.has(ext) || !ALLOWED_DOC_MIMES.has(file.mimetype)) {
    cb(new Error(`Unsupported file "${file.originalname}". Only PDF, DOCX, and TXT are allowed.`));
    return;
  }
  cb(null, true);
}

export const uploadDocumentsMiddleware = multer({
  storage: documentStorage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: MAX_DOCUMENT_SIZE_BYTES,
    files: 10,
  },
});

export const uploadSpreadsheetMiddleware = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_SHEET_EXTENSIONS.has(ext)) {
      cb(new Error('Only CSV, XLSX, and XLS spreadsheets are supported.'));
      return;
    }
    cb(null, true);
  },
  limits: {
    fileSize: MAX_SPREADSHEET_SIZE_BYTES,
    files: 1,
  },
});
