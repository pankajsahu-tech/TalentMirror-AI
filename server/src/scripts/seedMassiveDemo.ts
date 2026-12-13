import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { AuditLog } from '../models/AuditLog';
import { DiscoveredSkill } from '../models/DiscoveredSkill';
import { DocumentRecord } from '../models/DocumentRecord';
import { Employee } from '../models/Employee';
import { Organization } from '../models/Organization';
import { PeerEndorsement } from '../models/PeerEndorsement';
import { Project } from '../models/Project';
import { ProposedTeam } from '../models/ProposedTeam';
import { User } from '../models/User';

const DEMO_SLUG = 'hyperscale-demo';
const DEMO_PASSWORD = 'DemoPass123!';

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Akash', 'Ananya', 'Arjun', 'Bhavna', 'Chetan', 'Deepak', 'Divya', 'Gaurav',
  'Harsh', 'Ishaan', 'Jaya', 'Kabir', 'Kavya', 'Kiran', 'Lakshmi', 'Manish', 'Meera', 'Neha',
  'Nikhil', 'Pooja', 'Pranav', 'Priya', 'Rahul', 'Rajesh', 'Rhea', 'Rohan', 'Roshni', 'Sahil',
  'Sanya', 'Siddharth', 'Simran', 'Sneha', 'Suresh', 'Tanvi', 'Tarun', 'Varun', 'Vidya', 'Yash',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Nair', 'Mehta', 'Kapoor', 'Iyer', 'Reddy', 'Joshi', 'Kulkarni',
  'Gupta', 'Malhotra', 'Bhatia', 'Desai', 'Menon', 'Saxena', 'Choudhary', 'Agarwal', 'Bose', 'Das',
];

const DEPARTMENTS = [
  {
    name: 'Engineering',
    titles: ['Software Engineer', 'Backend Engineer', 'Frontend Engineer', 'Staff Engineer'],
    skills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Docker', 'Python'],
    interests: ['System Design', 'Cloud Architecture'],
  },
  {
    name: 'Data Science',
    titles: ['Data Analyst', 'ML Engineer', 'Data Scientist', 'Analytics Engineer'],
    skills: ['Python', 'SQL', 'Machine Learning', 'Data Analysis'],
    interests: ['AI Engineering', 'MLOps'],
  },
  {
    name: 'Product',
    titles: ['Product Manager', 'Associate PM', 'Product Specialist'],
    skills: ['Product Strategy', 'Stakeholder Management', 'Agile Delivery', 'SQL'],
    interests: ['AI Product Management', 'Growth Strategy'],
  },
  {
    name: 'Operations',
    titles: ['Operations Analyst', 'Site Reliability Analyst', 'Release Coordinator'],
    skills: ['DevOps & CI/CD', 'Kubernetes', 'Docker', 'SQL'],
    interests: ['Platform Engineering', 'Reliability'],
  },
  {
    name: 'Design',
    titles: ['UX Designer', 'Product Designer', 'UX Researcher'],
    skills: ['UX Research', 'Technical Writing', 'React'],
    interests: ['Design Systems', 'Accessibility'],
  },
  {
    name: 'Security',
    titles: ['Security Analyst', 'AppSec Engineer', 'Compliance Lead'],
    skills: ['Security & Compliance', 'Python', 'Cloud Architecture'],
    interests: ['Zero Trust Architecture', 'Threat Modeling'],
  },
];

const LOCATIONS = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Remote', 'Delhi NCR'];
const AVAILABILITIES: Array<'available' | 'partially_available' | 'allocated'> = [
  'available',
  'available',
  'partially_available',
  'allocated',
];

async function seedMassiveDemo(): Promise<void> {
  await mongoose.connect(env.mongodbUri);
  console.log('[Massive Seed] Connected to MongoDB');

  const existingOrg = await Organization.findOne({ slug: DEMO_SLUG });
  if (existingOrg) {
    const orgId = existingOrg._id;
    await Promise.all([
      AuditLog.deleteMany({ organizationId: orgId }),
      ProposedTeam.deleteMany({ organizationId: orgId }),
      Project.deleteMany({ organizationId: orgId }),
      PeerEndorsement.deleteMany({ organizationId: orgId }),
      DiscoveredSkill.deleteMany({ organizationId: orgId }),
      DocumentRecord.deleteMany({ organizationId: orgId }),
      Employee.deleteMany({ organizationId: orgId }),
      User.deleteMany({ organizationId: orgId }),
      Organization.deleteOne({ _id: orgId }),
    ]);
    fs.rmSync(path.resolve(process.cwd(), 'uploads', orgId.toString()), {
      recursive: true,
      force: true,
    });
    console.log('[Massive Seed] Cleared previous HyperScale Demo Corp data');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const demoOrg = await Organization.create({
    name: 'HyperScale Demo Corp',
    slug: DEMO_SLUG,
    industry: 'Global Cloud & AI (100-Employee Demo)',
    status: 'active',
  });

  const hrUser = await User.create({
    organizationId: demoOrg._id,
    fullName: 'Ananya Verma (VP Talent & HR)',
    email: 'hr@hyperscale.demo',
    passwordHash,
    role: 'hr_admin',
    status: 'active',
    lastLoginAt: new Date(),
  });

  demoOrg.createdBy = hrUser._id;
  await demoOrg.save();

  const uploadDir = path.resolve(process.cwd(), 'uploads', demoOrg._id.toString());
  fs.mkdirSync(uploadDir, { recursive: true });

  // 1. Employee #1: The Google-Crack Interview Hidden Superstar
  const superstarUser = await User.create({
    organizationId: demoOrg._id,
    fullName: 'Vikramaditya Rao',
    email: 'vikram.google@hyperscale.demo',
    passwordHash,
    role: 'employee',
    status: 'active',
  });

  const superstarEmp = await Employee.create({
    organizationId: demoOrg._id,
    userId: superstarUser._id,
    fullName: 'Vikramaditya Rao',
    email: 'vikram.google@hyperscale.demo',
    department: 'Operations',
    currentTitle: 'Support Systems Analyst',
    location: 'Bengaluru',
    availabilityStatus: 'available',
    bio: 'Competitive programmer and distributed systems architect currently in Support Operations; mentored 12 engineers for L5/L6 FAANG & Google-level coding and system design interviews.',
    declaredSkills: [
      { name: 'Data Structures & Algorithms', level: 'expert', yearsOfExperience: 7 },
      { name: 'System Design', level: 'expert', yearsOfExperience: 7 },
      { name: 'Distributed Systems', level: 'expert', yearsOfExperience: 6 },
      { name: 'Python', level: 'expert', yearsOfExperience: 6 },
      { name: 'C++', level: 'expert', yearsOfExperience: 6 },
      { name: 'SQL', level: 'advanced', yearsOfExperience: 5 },
      { name: 'Kubernetes', level: 'advanced', yearsOfExperience: 4 },
    ],
    experience: [
      {
        company: 'HyperScale Demo Corp',
        title: 'Support Systems Analyst',
        startDate: '2022-01',
        current: true,
        description:
          'Tech lead for internal latency triage; designed sharded caching and Raft-inspired failover tooling.',
      },
      {
        company: 'CoreScale Cloud',
        title: 'Senior Systems Engineer',
        startDate: '2018-06',
        endDate: '2021-12',
        current: false,
        description: 'Built distributed search indexing handling 10M+ QPS in C++ and Python.',
      },
    ],
    education: [
      {
        institution: 'IIT Madras',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science & Engineering',
        graduationYear: '2018',
      },
    ],
    certifications: [
      { name: 'Google Cloud Professional Cloud Architect', issuer: 'Google Cloud', issueDate: '2024' },
      { name: 'Certified Kubernetes Administrator (CKA)', issuer: 'CNCF', issueDate: '2023' },
    ],
    projectHistory: [
      {
        name: 'Global Search Latency Rescue',
        role: 'Principal Architect & Lead',
        summary: 'Rewrote graph traversal and LRU distributed cache, cutting p99 latency by 72%.',
        technologies: ['C++', 'Python', 'Kubernetes', 'Distributed Systems'],
        duration: '5 months',
      },
    ],
    careerInterests: ['Principal Distributed Systems', 'Staff Software Engineering', 'AI Infrastructure'],
    onboardingStatus: 'active',
    source: 'resume_upload',
    lastDiscoveryStatus: 'completed',
    lastDiscoveryAt: new Date(),
    invitedBy: hrUser._id,
    joinedAt: new Date(),
  });

  const superstarCv = [
    'Vikramaditya Rao',
    'vikram.google@hyperscale.demo | Bengaluru',
    'PROFILE: IIT Madras CS graduate with Google L5/L6-caliber Data Structures & Algorithms and Distributed Systems mastery.',
    'HIGHLIGHTS:',
    '- Solved 900+ LeetCode Hard dynamic programming, segment tree, and graph optimization problems; ICPC Regionalist.',
    '- Designed multi-region distributed search & consensus systems serving 10M+ QPS with C++, Python, and Kubernetes.',
    '- Led a cross-functional squad of 8 engineers and mentored 12 colleagues to crack Google-level System Design interviews.',
  ].join('\n');

  const storedCvName = `${crypto.randomUUID()}.txt`;
  const storedCvPath = path.join(uploadDir, storedCvName);
  fs.writeFileSync(storedCvPath, superstarCv, 'utf8');

  await DocumentRecord.create({
    organizationId: demoOrg._id,
    employeeId: superstarEmp._id,
    uploadedBy: superstarUser._id,
    originalName: 'vikram_rao_google_level_cv.txt',
    storedName: storedCvName,
    storagePath: storedCvPath,
    mimeType: 'text/plain',
    fileExtension: '.txt',
    sizeBytes: Buffer.byteLength(superstarCv, 'utf8'),
    checksumSha256: crypto.createHash('sha256').update(superstarCv).digest('hex'),
    processingStatus: 'processed',
    reviewStatus: 'confirmed',
    extractedText: superstarCv,
    extractedProfile: {
      fullName: 'Vikramaditya Rao',
      email: 'vikram.google@hyperscale.demo',
      summary: superstarCv.slice(0, 260),
      detectedKeywords: ['Python', 'Kubernetes', 'System Design', 'Distributed Systems'],
    },
    reviewedBy: hrUser._id,
    reviewedAt: new Date(),
  });

  await DiscoveredSkill.insertMany([
    {
      organizationId: demoOrg._id,
      employeeId: superstarEmp._id,
      skillName: 'Data Structures & Algorithms',
      canonicalSkill: 'System Design',
      similarityScore: 0.88,
      category: 'technical',
      confidence: 0.98,
      evidenceQuotation: 'Solved 900+ LeetCode Hard dynamic programming, segment tree, and graph optimization problems',
      sourceDocument: 'vikram_rao_google_level_cv.txt',
      isHiddenFromTitle: true,
      status: 'hr_verified',
    },
    {
      organizationId: demoOrg._id,
      employeeId: superstarEmp._id,
      skillName: 'Distributed Systems',
      canonicalSkill: 'Cloud Architecture',
      similarityScore: 0.91,
      category: 'technical',
      confidence: 0.97,
      evidenceQuotation: 'Designed multi-region distributed search & consensus systems serving 10M+ QPS',
      sourceDocument: 'vikram_rao_google_level_cv.txt',
      isHiddenFromTitle: true,
      status: 'hr_verified',
    },
    {
      organizationId: demoOrg._id,
      employeeId: superstarEmp._id,
      skillName: 'Technical Interview Mentorship & Leadership',
      canonicalSkill: 'Cross-Functional Leadership',
      similarityScore: 0.89,
      category: 'leadership',
      confidence: 0.95,
      evidenceQuotation: 'Led a cross-functional squad of 8 engineers and mentored 12 colleagues to crack Google-level System Design interviews',
      sourceDocument: 'vikram_rao_google_level_cv.txt',
      isHiddenFromTitle: true,
      status: 'employee_approved',
    },
  ]);

  // 2. Bulk-create 99 additional employees (Total = 100 employees!)
  const userDocs = [];
  for (let i = 2; i <= 100; i++) {
    const first = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const fullName = `${first} ${last}`;
    const email = `emp${i}@hyperscale.demo`;
    userDocs.push({
      _id: new mongoose.Types.ObjectId(),
      organizationId: demoOrg._id,
      fullName,
      email,
      passwordHash,
      role: 'employee' as const,
      status: 'active' as const,
    });
  }
  await User.insertMany(userDocs);

  const empDocs = userDocs.map((u, idx) => {
    const num = idx + 2;
    const dept = DEPARTMENTS[idx % DEPARTMENTS.length];
    const title = dept.titles[idx % dept.titles.length];
    const location = LOCATIONS[idx % LOCATIONS.length];
    const availabilityStatus = AVAILABILITIES[idx % AVAILABILITIES.length];
    const expYears = 1 + (idx % 8);
    const skillA = dept.skills[idx % dept.skills.length];
    const skillB = dept.skills[(idx + 1) % dept.skills.length];

    return {
      _id: new mongoose.Types.ObjectId(),
      organizationId: demoOrg._id,
      userId: u._id,
      fullName: u.fullName,
      email: u.email,
      department: dept.name,
      currentTitle: title,
      location,
      availabilityStatus,
      bio: `${title} in ${dept.name} focusing on ${skillA} and ${skillB}.`,
      declaredSkills: [
        { name: skillA, level: expYears >= 4 ? 'expert' : 'advanced', yearsOfExperience: expYears },
        { name: skillB, level: 'intermediate', yearsOfExperience: Math.max(1, expYears - 1) },
      ],
      experience: [
        {
          company: 'HyperScale Demo Corp',
          title,
          startDate: `${2026 - expYears}-01`,
          current: true,
        },
      ],
      projectHistory: [
        {
          name: num % 2 === 0 ? 'Global Search Latency Rescue' : 'Enterprise Core Platform',
          role: idx % 9 === 0 ? 'Tech Lead' : 'Contributor',
          summary: `Delivered ${skillA} modules for internal platform.`,
          technologies: [skillA, skillB],
          duration: '4 months',
        },
      ],
      careerInterests: [dept.interests[idx % dept.interests.length]],
      onboardingStatus: 'active',
      source: 'csv_import',
      invitedBy: hrUser._id,
      joinedAt: new Date(),
    };
  });

  const insertedEmployees = await Employee.insertMany(empDocs);

  // Add hidden AI-discovered skills to 25 employees for rich Analytics & Hidden Talent charts
  const aiSkillInserts = [];
  const hiddenCategories = ['technical', 'leadership', 'transferable', 'domain', 'project'] as const;
  for (let i = 0; i < 25; i++) {
    const emp = insertedEmployees[i];
    const cat = hiddenCategories[i % hiddenCategories.length];
    const hiddenSkillName =
      cat === 'leadership'
        ? 'Agile Squad Mentoring'
        : cat === 'domain'
        ? 'FinTech Compliance'
        : cat === 'transferable'
        ? 'Technical Writing'
        : cat === 'project'
        ? 'Cross-Team Delivery'
        : i % 2 === 0
        ? 'Kubernetes'
        : 'SQL';

    aiSkillInserts.push({
      organizationId: demoOrg._id,
      employeeId: emp._id,
      skillName: hiddenSkillName,
      canonicalSkill: hiddenSkillName,
      similarityScore: 0.9,
      category: cat,
      confidence: 0.86,
      evidenceQuotation: `Delivered ${emp.declaredSkills[0]?.name || 'platform'} modules for internal platform`,
      sourceDocument: 'Employee Profile',
      isHiddenFromTitle: true,
      status: i % 3 === 0 ? 'hr_verified' : 'employee_approved',
    });
  }
  await DiscoveredSkill.insertMany(aiSkillInserts);

  // 3. Create 3 Enterprise Projects
  await Project.insertMany([
    {
      organizationId: demoOrg._id,
      createdBy: hrUser._id,
      title: 'Global Distributed Search & Ranking Engine',
      description:
        'High-throughput distributed search architecture requiring Google-level algorithms, system design, Python, and Kubernetes.',
      targetDepartment: 'Engineering',
      requiredSkills: [
        { name: 'Data Structures & Algorithms', priority: 'must_have' },
        { name: 'System Design', priority: 'must_have' },
        { name: 'Distributed Systems', priority: 'must_have' },
        { name: 'Python', priority: 'nice_to_have' },
        { name: 'Kubernetes', priority: 'nice_to_have' },
      ],
      minExperienceYears: 5,
      duration: '9 months',
      teamSize: 3,
      availabilityExpectation: 'full_time',
      leadershipRequired: true,
      leadershipDetails: 'Must mentor engineers and lead distributed architecture',
      status: 'confirmed',
    },
    {
      organizationId: demoOrg._id,
      createdBy: hrUser._id,
      title: 'Enterprise Real-Time Analytics UI',
      description: 'Customer-facing React, TypeScript, and SQL telemetry platform.',
      targetDepartment: 'Engineering',
      requiredSkills: [
        { name: 'React', priority: 'must_have' },
        { name: 'TypeScript', priority: 'must_have' },
        { name: 'SQL', priority: 'nice_to_have' },
      ],
      minExperienceYears: 3,
      duration: '6 months',
      teamSize: 4,
      availabilityExpectation: 'full_time',
      leadershipRequired: false,
      status: 'confirmed',
    },
    {
      organizationId: demoOrg._id,
      createdBy: hrUser._id,
      title: 'Zero-Trust Identity & Audit Platform',
      description: 'Security & compliance hardening across cloud services.',
      targetDepartment: 'Security',
      requiredSkills: [
        { name: 'Security & Compliance', priority: 'must_have' },
        { name: 'Cloud Architecture', priority: 'must_have' },
        { name: 'Python', priority: 'nice_to_have' },
      ],
      minExperienceYears: 4,
      duration: '5 months',
      teamSize: 3,
      availabilityExpectation: 'part_time',
      leadershipRequired: true,
      status: 'confirmed',
    },
  ]);

  // 4. Seed Peer Endorsements (approved + flagged for HR Moderation demo)
  await PeerEndorsement.insertMany([
    {
      organizationId: demoOrg._id,
      giverEmployeeId: insertedEmployees[0]._id,
      recipientEmployeeId: superstarEmp._id,
      giverName: insertedEmployees[0].fullName,
      recipientName: superstarEmp.fullName,
      skillName: 'System Design',
      normalizedSkillKey: 'system design',
      context:
        'Vikramaditya redesigned our graph traversal and distributed cache during Global Search Latency Rescue.',
      growthSuggestion: 'Host a monthly algorithms & system design clinic for the org.',
      visibility: 'recipient_and_hr',
      sharedProjects: ['Global Search Latency Rescue'],
      fraudFlags: [],
      moderationStatus: 'approved',
    },
    {
      organizationId: demoOrg._id,
      giverEmployeeId: insertedEmployees[3]._id,
      recipientEmployeeId: insertedEmployees[4]._id,
      giverName: insertedEmployees[3].fullName,
      recipientName: insertedEmployees[4].fullName,
      skillName: 'Cloud Architecture',
      normalizedSkillKey: 'cloud architecture',
      context: 'Endorsed without a documented shared project for HR moderation demonstration.',
      visibility: 'recipient_and_hr',
      sharedProjects: [],
      fraudFlags: ['NO_SHARED_PROJECT'],
      moderationStatus: 'flagged',
    },
  ]);

  console.log('\n[Massive Seed] 100-Employee Isolated Demo Organization Ready!');
  console.log('  Organization:         HyperScale Demo Corp (100 Employees)');
  console.log('  HR Admin Login:       hr@hyperscale.demo / DemoPass123!');
  console.log('  Google-Skill Emp:     vikram.google@hyperscale.demo / DemoPass123!');
  await mongoose.disconnect();
}

seedMassiveDemo().catch((err) => {
  console.error('[Massive Seed Error]', err);
  process.exit(1);
});
