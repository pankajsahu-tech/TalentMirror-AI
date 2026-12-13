import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { NextFunction, Request, Response } from 'express';
import { DocumentRecord } from '../models/DocumentRecord';
import { Employee } from '../models/Employee';
import { extractBasicProfileFromText, extractTextFromFile } from '../services/documentParser';

async function computeFileSha256(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function uploadDocuments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const files = req.files as Express.Multer.File[] | undefined;

    if (!files || files.length === 0) {
      res.status(400).json({ status: 'error', message: 'Please select at least one PDF, DOCX, or TXT file' });
      return;
    }

    let linkedEmployeeId: string | undefined;
    if (auth.user.role === 'employee') {
      const ownEmployee = await Employee.findOne({
        userId: auth.user._id,
        organizationId: auth.user.organizationId,
      });
      linkedEmployeeId = ownEmployee?._id.toString();
    } else if (typeof req.body?.employeeId === 'string' && req.body.employeeId.trim()) {
      const targetEmp = await Employee.findOne({
        _id: req.body.employeeId.trim(),
        organizationId: auth.user.organizationId,
      });
      if (!targetEmp) {
        for (const f of files) {
          await fs.unlink(f.path).catch(() => undefined);
        }
        res.status(404).json({ status: 'error', message: 'Target employee not found in your organization' });
        return;
      }
      linkedEmployeeId = targetEmp._id.toString();
    }

    const uploaded: unknown[] = [];
    const duplicates: Array<{ fileName: string; reason: string }> = [];
    const failed: Array<{ fileName: string; reason: string }> = [];

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase() as '.pdf' | '.docx' | '.txt';
      try {
        const checksum = await computeFileSha256(file.path);
        const existing = await DocumentRecord.findOne({
          organizationId: auth.user.organizationId,
          checksumSha256: checksum,
        });

        if (existing) {
          await fs.unlink(file.path).catch(() => undefined);
          duplicates.push({
            fileName: file.originalname,
            reason: `Duplicate of "${existing.originalName}" already uploaded in this organization`,
          });
          continue;
        }

        const doc = await DocumentRecord.create({
          organizationId: auth.user.organizationId,
          employeeId: linkedEmployeeId,
          uploadedBy: auth.user._id,
          originalName: file.originalname,
          storedName: file.filename,
          storagePath: file.path,
          mimeType: file.mimetype,
          fileExtension: ext,
          sizeBytes: file.size,
          checksumSha256: checksum,
          processingStatus: 'processing',
          reviewStatus: 'pending_review',
        });

        try {
          const text = await extractTextFromFile(file.path, ext);
          const extractedProfile = extractBasicProfileFromText(text);

          doc.extractedText = text.slice(0, 20000);
          doc.extractedProfile = extractedProfile;
          doc.processingStatus = 'processed';
          await doc.save();
        } catch (parseErr) {
          doc.processingStatus = 'failed';
          doc.errorMessage =
            parseErr instanceof Error ? parseErr.message : 'Unable to extract text from file';
          await doc.save();
        }

        uploaded.push(doc.toJSON());
      } catch (err) {
        await fs.unlink(file.path).catch(() => undefined);
        failed.push({
          fileName: file.originalname,
          reason: err instanceof Error ? err.message : 'Upload failed',
        });
      }
    }

    const statusCode = uploaded.length > 0 ? 201 : duplicates.length > 0 ? 409 : 400;
    res.status(statusCode).json({
      status: uploaded.length > 0 ? 'ok' : 'error',
      uploaded,
      duplicates,
      failed,
    });
  } catch (error) {
    next(error);
  }
}

export async function listDocuments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const filter: Record<string, unknown> = {
      organizationId: auth.user.organizationId,
    };

    if (auth.user.role === 'employee') {
      const ownEmployee = await Employee.findOne({
        userId: auth.user._id,
        organizationId: auth.user.organizationId,
      });
      filter.$or = [
        { uploadedBy: auth.user._id },
        ...(ownEmployee ? [{ employeeId: ownEmployee._id }] : []),
      ];
    } else if (typeof req.query.reviewStatus === 'string') {
      filter.reviewStatus = req.query.reviewStatus;
    }

    const documents = await DocumentRecord.find(filter)
      .select('-extractedText')
      .sort({ createdAt: -1 });

    res.status(200).json({ status: 'ok', documents });
  } catch (error) {
    next(error);
  }
}

export async function reviewDocument(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { action, fullName, email, department, currentTitle, location, phone, bio } =
      req.body as {
        action?: 'confirm' | 'reject';
        fullName?: string;
        email?: string;
        department?: string;
        currentTitle?: string;
        location?: string;
        phone?: string;
        bio?: string;
      };

    if (action !== 'confirm' && action !== 'reject') {
      res.status(400).json({ status: 'error', message: 'Action must be "confirm" or "reject"' });
      return;
    }

    const doc = await DocumentRecord.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });

    if (!doc) {
      res.status(404).json({ status: 'error', message: 'Document not found in your organization' });
      return;
    }

    if (action === 'reject') {
      doc.reviewStatus = 'rejected';
      doc.reviewedBy = auth.user._id;
      doc.reviewedAt = new Date();
      await doc.save();
      res.status(200).json({ status: 'ok', document: doc.toJSON() });
      return;
    }

    // Confirm action: apply reviewed fields to existing or new Employee record
    const resolvedName = (fullName || doc.extractedProfile?.fullName || '').trim();
    const resolvedEmail = (email || doc.extractedProfile?.email || '').trim().toLowerCase();
    const resolvedDept = (department || '').trim();
    const resolvedTitle = (currentTitle || '').trim();

    if (!resolvedName || !resolvedEmail || !resolvedDept || !resolvedTitle) {
      res.status(400).json({
        status: 'error',
        message: 'Full name, email, department, and current title are required to confirm profile',
      });
      return;
    }

    let employee = await Employee.findOne({
      organizationId: auth.user.organizationId,
      $or: [
        ...(doc.employeeId ? [{ _id: doc.employeeId }] : []),
        { email: resolvedEmail },
      ],
    });

    if (employee) {
      employee.fullName = resolvedName;
      employee.department = resolvedDept;
      employee.currentTitle = resolvedTitle;
      if (location !== undefined) employee.location = location.trim();
      if (phone !== undefined || doc.extractedProfile?.phone) {
        employee.phone = (phone ?? doc.extractedProfile?.phone ?? '').trim();
      }
      if (bio !== undefined) employee.bio = bio.trim();
      await employee.save();
    } else {
      employee = await Employee.create({
        organizationId: auth.user.organizationId,
        fullName: resolvedName,
        email: resolvedEmail,
        department: resolvedDept,
        currentTitle: resolvedTitle,
        location: location?.trim() || undefined,
        phone: (phone ?? doc.extractedProfile?.phone)?.trim() || undefined,
        bio: (bio ?? doc.extractedProfile?.summary)?.trim() || undefined,
        onboardingStatus: 'imported',
        source: 'resume_upload',
        invitedBy: auth.user._id,
      });
    }

    doc.employeeId = employee._id;
    doc.reviewStatus = 'confirmed';
    doc.reviewedBy = auth.user._id;
    doc.reviewedAt = new Date();
    await doc.save();

    res.status(200).json({
      status: 'ok',
      document: doc.toJSON(),
      employee,
    });
  } catch (error) {
    next(error);
  }
}
