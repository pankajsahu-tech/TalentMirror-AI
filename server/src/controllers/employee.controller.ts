import { NextFunction, Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { env } from '../config/env';
import { Employee } from '../models/Employee';
import { User } from '../models/User';
import { generateInviteToken } from '../utils/auth';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function inviteEmployee(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { fullName, email, department, currentTitle, location } = req.body as {
      fullName?: string;
      email?: string;
      department?: string;
      currentTitle?: string;
      location?: string;
    };

    if (!fullName || fullName.trim().length < 2) {
      res.status(400).json({ status: 'error', message: 'Employee full name is required' });
      return;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      res.status(400).json({ status: 'error', message: 'Please provide a valid email address' });
      return;
    }
    if (!department || !currentTitle) {
      res.status(400).json({ status: 'error', message: 'Department and current title are required' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409).json({
        status: 'error',
        message: 'A user with this email already exists in TalentMirror AI',
      });
      return;
    }

    const { rawToken, tokenHash } = generateInviteToken();

    const invitedUser = await User.create({
      organizationId: auth.user.organizationId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      role: 'employee',
      status: 'invited',
      inviteTokenHash: tokenHash,
      inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });

    const employee = await Employee.create({
      organizationId: auth.user.organizationId,
      userId: invitedUser._id,
      fullName: fullName.trim(),
      email: normalizedEmail,
      department: department.trim(),
      currentTitle: currentTitle.trim(),
      location: location?.trim() || undefined,
      onboardingStatus: 'invited',
      source: 'invite',
      invitedBy: auth.user._id,
    });

    res.status(201).json({
      status: 'ok',
      employee,
      inviteUrl: `${env.clientUrl}/accept-invite?token=${rawToken}`,
      inviteToken: rawToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function createEmployeeDirect(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { fullName, email, department, currentTitle, location, phone, bio } = req.body as {
      fullName?: string;
      email?: string;
      department?: string;
      currentTitle?: string;
      location?: string;
      phone?: string;
      bio?: string;
    };

    if (!fullName || !email || !department || !currentTitle) {
      res.status(400).json({
        status: 'error',
        message: 'Full name, email, department, and current title are required',
      });
      return;
    }

    const employee = await Employee.create({
      organizationId: auth.user.organizationId,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      department: department.trim(),
      currentTitle: currentTitle.trim(),
      location: location?.trim() || undefined,
      phone: phone?.trim() || undefined,
      bio: bio?.trim() || undefined,
      onboardingStatus: 'active',
      source: 'manual',
      invitedBy: auth.user._id,
    });

    res.status(201).json({ status: 'ok', employee });
  } catch (error) {
    next(error);
  }
}

export async function updateEmployeeByHr(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const {
      fullName,
      department,
      currentTitle,
      location,
      phone,
      linkedInUrl,
      bio,
      onboardingStatus,
    } = req.body as Record<string, string | undefined>;

    const updates: Record<string, unknown> = {};
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (department !== undefined) updates.department = department.trim();
    if (currentTitle !== undefined) updates.currentTitle = currentTitle.trim();
    if (location !== undefined) updates.location = location.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (linkedInUrl !== undefined) updates.linkedInUrl = linkedInUrl.trim();
    if (bio !== undefined) updates.bio = bio.trim();
    if (onboardingStatus && ['invited', 'active', 'imported'].includes(onboardingStatus)) {
      updates.onboardingStatus = onboardingStatus;
    }

    const employee = await Employee.findOneAndUpdate(
      { _id: req.params.id, organizationId: auth.user.organizationId },
      updates,
      { new: true, runValidators: true }
    );

    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee not found in your organization' });
      return;
    }

    res.status(200).json({ status: 'ok', employee });
  } catch (error) {
    next(error);
  }
}

export async function bulkImportEmployees(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    if (!req.file) {
      res.status(400).json({ status: 'error', message: 'Please upload a CSV or Excel file' });
      return;
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      res.status(400).json({ status: 'error', message: 'Uploaded spreadsheet is empty' });
      return;
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheetName], {
      defval: '',
    });

    if (rows.length === 0) {
      res.status(400).json({ status: 'error', message: 'No data rows found in spreadsheet' });
      return;
    }

    const existingEmployees = await Employee.find({
      organizationId: auth.user.organizationId,
    }).select('email');
    const existingEmailSet = new Set(existingEmployees.map((e) => e.email.toLowerCase()));
    const seenInFile = new Set<string>();

    const toInsert: Array<Record<string, unknown>> = [];
    const skippedDuplicates: Array<{ row: number; email: string; reason: string }> = [];
    const rowErrors: Array<{ row: number; reason: string }> = [];

    rows.forEach((rawRow, index) => {
      const rowNum = index + 2; // 1-based + header row
      const normalized: Record<string, string> = {};
      for (const [key, value] of Object.entries(rawRow)) {
        normalized[key.trim().toLowerCase()] = String(value ?? '').trim();
      }

      const fullName = normalized.fullname || normalized.full_name || normalized.name || '';
      const email = (normalized.email || normalized.work_email || '').toLowerCase();
      const department = normalized.department || normalized.dept || '';
      const currentTitle = normalized.currenttitle || normalized.title || normalized.role || '';
      const location = normalized.location || '';

      if (!fullName || !email || !department || !currentTitle) {
        rowErrors.push({
          row: rowNum,
          reason: 'Missing required columns (fullName, email, department, currentTitle)',
        });
        return;
      }

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        rowErrors.push({ row: rowNum, reason: `Invalid email "${email}"` });
        return;
      }

      if (existingEmailSet.has(email) || seenInFile.has(email)) {
        skippedDuplicates.push({
          row: rowNum,
          email,
          reason: existingEmailSet.has(email)
            ? 'Already exists in organization'
            : 'Duplicate email within file',
        });
        return;
      }

      seenInFile.add(email);
      toInsert.push({
        organizationId: auth.user.organizationId,
        fullName,
        email,
        department,
        currentTitle,
        location: location || undefined,
        onboardingStatus: 'imported',
        source: 'csv_import',
        invitedBy: auth.user._id,
      });
    });

    const created = toInsert.length > 0 ? await Employee.insertMany(toInsert) : [];

    res.status(200).json({
      status: 'ok',
      totalRows: rows.length,
      createdCount: created.length,
      skippedDuplicates,
      rowErrors,
      created,
    });
  } catch (error) {
    next(error);
  }
}

export async function listOrganizationEmployees(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employees = await Employee.find({
      organizationId: auth.user.organizationId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      status: 'ok',
      employees,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEmployeeById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employee = await Employee.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });

    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee not found in your organization' });
      return;
    }

    res.status(200).json({ status: 'ok', employee });
  } catch (error) {
    next(error);
  }
}

export async function getMyEmployeeProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employee = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });

    res.status(200).json({
      status: 'ok',
      employee,
    });
  } catch (error) {
    next(error);
  }
}

export async function createMyEmployeeProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const existing = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (existing) {
      res.status(409).json({ status: 'error', message: 'Employee profile already exists' });
      return;
    }

    const { department, currentTitle, location, bio } = req.body as {
      department?: string;
      currentTitle?: string;
      location?: string;
      bio?: string;
    };

    if (!department || !currentTitle) {
      res.status(400).json({ status: 'error', message: 'Department and current title are required' });
      return;
    }

    const employee = await Employee.create({
      organizationId: auth.user.organizationId,
      userId: auth.user._id,
      fullName: auth.user.fullName,
      email: auth.user.email,
      department: department.trim(),
      currentTitle: currentTitle.trim(),
      location: location?.trim() || undefined,
      bio: bio?.trim() || undefined,
      onboardingStatus: 'active',
      source: 'manual',
      joinedAt: new Date(),
    });

    res.status(201).json({ status: 'ok', employee });
  } catch (error) {
    next(error);
  }
}

export async function updateMyEmployeeProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const {
      fullName,
      department,
      currentTitle,
      location,
      phone,
      linkedInUrl,
      bio,
      declaredSkills,
      experience,
      education,
      certifications,
      projectHistory,
      careerInterests,
    } = req.body as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    if (typeof fullName === 'string' && fullName.trim()) updates.fullName = fullName.trim();
    if (typeof department === 'string' && department.trim()) updates.department = department.trim();
    if (typeof currentTitle === 'string' && currentTitle.trim()) {
      updates.currentTitle = currentTitle.trim();
    }
    if (typeof location === 'string') updates.location = location.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof linkedInUrl === 'string') updates.linkedInUrl = linkedInUrl.trim();
    if (typeof bio === 'string') updates.bio = bio.trim();
    if (Array.isArray(declaredSkills)) updates.declaredSkills = declaredSkills;
    if (Array.isArray(experience)) updates.experience = experience;
    if (Array.isArray(education)) updates.education = education;
    if (Array.isArray(certifications)) updates.certifications = certifications;
    if (Array.isArray(projectHistory)) updates.projectHistory = projectHistory;
    if (Array.isArray(careerInterests)) updates.careerInterests = careerInterests;

    const employee = await Employee.findOneAndUpdate(
      {
        userId: auth.user._id,
        organizationId: auth.user.organizationId,
      },
      updates,
      { new: true, runValidators: true }
    );

    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee profile not found' });
      return;
    }

    res.status(200).json({ status: 'ok', employee });
  } catch (error) {
    next(error);
  }
}
