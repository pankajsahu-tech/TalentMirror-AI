import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { Employee } from '../models/Employee';
import { Organization } from '../models/Organization';
import { User } from '../models/User';
import {
  clearAuthCookie,
  hashInviteToken,
  setAuthCookie,
  signAuthToken,
  slugifyOrganizationName,
} from '../utils/auth';

const BCRYPT_SALT_ROUNDS = 12;

export async function registerOrganization(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { organizationName, industry, fullName, email, password } = req.body as {
      organizationName?: string;
      industry?: string;
      fullName?: string;
      email?: string;
      password?: string;
    };

    if (!organizationName || organizationName.trim().length < 2) {
      res.status(400).json({ status: 'error', message: 'Organization name must be at least 2 characters' });
      return;
    }
    if (!fullName || fullName.trim().length < 2) {
      res.status(400).json({ status: 'error', message: 'Full name must be at least 2 characters' });
      return;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      res.status(400).json({ status: 'error', message: 'Please provide a valid work email' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409).json({ status: 'error', message: 'An account with this email already exists' });
      return;
    }

    const baseSlug = slugifyOrganizationName(organizationName);
    let slug = baseSlug;
    let suffix = 1;
    while (await Organization.exists({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const organization = await Organization.create({
      name: organizationName.trim(),
      slug,
      industry: industry?.trim() || undefined,
      status: 'active',
    });

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // First user registering an organization always becomes its HR/Admin
    const user = await User.create({
      organizationId: organization._id,
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'hr_admin',
      status: 'active',
      lastLoginAt: new Date(),
    });

    organization.createdBy = user._id;
    await organization.save();

    const token = signAuthToken({
      sub: user._id.toString(),
      orgId: organization._id.toString(),
      role: user.role,
    });

    setAuthCookie(res, token);

    res.status(201).json({
      status: 'ok',
      token,
      user: user.toJSON(),
      organization,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ status: 'error', message: 'Email and password are required' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      res.status(401).json({ status: 'error', message: 'Invalid email or password' });
      return;
    }

    if (user.status === 'invited') {
      res.status(403).json({
        status: 'error',
        message: 'Account is pending invitation acceptance. Please use your invite link first.',
      });
      return;
    }

    if (user.status !== 'active' || !user.passwordHash) {
      res.status(403).json({ status: 'error', message: 'Account is disabled' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ status: 'error', message: 'Invalid email or password' });
      return;
    }

    const organization = await Organization.findById(user.organizationId);
    if (!organization || organization.status !== 'active') {
      res.status(403).json({ status: 'error', message: 'Organization is unavailable' });
      return;
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken({
      sub: user._id.toString(),
      orgId: organization._id.toString(),
      role: user.role,
    });

    setAuthCookie(res, token);

    res.status(200).json({
      status: 'ok',
      token,
      user: user.toJSON(),
      organization,
    });
  } catch (error) {
    next(error);
  }
}

export function logout(_req: Request, res: Response): void {
  clearAuthCookie(res);
  res.status(200).json({ status: 'ok', message: 'Signed out successfully' });
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      res.status(401).json({ status: 'error', message: 'Authentication required' });
      return;
    }

    const { user, organization } = req.auth;
    const employee = await Employee.findOne({
      userId: user._id,
      organizationId: organization._id,
    });

    res.status(200).json({
      status: 'ok',
      user: user.toJSON(),
      organization,
      employee,
    });
  } catch (error) {
    next(error);
  }
}

export async function acceptInvite(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, password, fullName } = req.body as {
      token?: string;
      password?: string;
      fullName?: string;
    };

    if (!token || !password || password.length < 8) {
      res.status(400).json({
        status: 'error',
        message: 'Valid invitation token and password (minimum 8 characters) are required',
      });
      return;
    }

    const tokenHash = hashInviteToken(token.trim());
    const user = await User.findOne({
      inviteTokenHash: tokenHash,
      inviteExpiresAt: { $gt: new Date() },
      status: 'invited',
    }).select('+inviteTokenHash +inviteExpiresAt');

    if (!user) {
      res.status(400).json({
        status: 'error',
        message: 'Invitation token is invalid or has expired',
      });
      return;
    }

    const organization = await Organization.findById(user.organizationId);
    if (!organization || organization.status !== 'active') {
      res.status(403).json({ status: 'error', message: 'Organization is unavailable' });
      return;
    }

    user.passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    user.status = 'active';
    user.inviteTokenHash = undefined;
    user.inviteExpiresAt = undefined;
    user.lastLoginAt = new Date();
    if (fullName && fullName.trim().length >= 2) {
      user.fullName = fullName.trim();
    }
    await user.save();

    await Employee.findOneAndUpdate(
      { userId: user._id, organizationId: organization._id },
      {
        onboardingStatus: 'active',
        joinedAt: new Date(),
        ...(fullName && fullName.trim().length >= 2 ? { fullName: fullName.trim() } : {}),
      }
    );

    const jwtToken = signAuthToken({
      sub: user._id.toString(),
      orgId: organization._id.toString(),
      role: user.role,
    });

    setAuthCookie(res, jwtToken);

    res.status(200).json({
      status: 'ok',
      token: jwtToken,
      user: user.toJSON(),
      organization,
    });
  } catch (error) {
    next(error);
  }
}
