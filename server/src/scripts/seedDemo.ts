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

const DEMO_SLUG = 'talentmirror-demo';
const DEMO_PASSWORD = 'DemoPass123!';

async function seedDemoEnvironment(): Promise<void> {
  await mongoose.connect(env.mongodbUri);
  console.log('[Seed] Connected to MongoDB');

  // Remove any prior isolated demo org data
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
    console.log('[Seed] Cleared previous isolated demo environment');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const demoOrg = await Organization.create({
    name: 'TalentMirror Demo Corp',
    slug: DEMO_SLUG,
    industry: 'Enterprise Technology (Isolated Demo)',
    status: 'active',
  });

  const hrUser = await User.create({
    organizationId: demoOrg._id,
    fullName: 'Elena Vance (Demo HR)',
    email: 'hr.demo@talentmirror.demo',
    passwordHash,
    role: 'hr_admin',
    status: 'active',
    lastLoginAt: new Date(),
  });

  demoOrg.createdBy = hrUser._id;
  await demoOrg.save();

  const uploadDir = path.resolve(process.cwd(), 'uploads', demoOrg._id.toString());
  fs.mkdirSync(uploadDir, { recursive: true });

  const demoEmployeesData = [
    {
      fullName: 'Aarav Mehta',
      email: 'aarav.demo@talentmirror.demo',
      department: 'Operations',
      currentTitle: 'Operations Analyst',
      location: 'Bengaluru',
      availabilityStatus: 'available' as const,
      bio: 'Operations specialist automating reporting pipelines and leading cross-team cloud migrations.',
      declaredSkills: [
        { name: 'SQL', level: 'advanced' as const, yearsOfExperience: 4 },
        { name: 'Data Analysis', level: 'expert' as const, yearsOfExperience: 5 },
      ],
      experience: [
        {
          company: 'TalentMirror Demo Corp',
          title: 'Operations Analyst',
          startDate: '2022-01',
          current: true,
          description: 'Automated SQL pipelines and mentored 4 junior analysts.',
        },
        {
          company: 'FinOps Systems',
          title: 'Junior Analyst',
          startDate: '2020-02',
          endDate: '2021-12',
          current: false,
        },
      ],
      projectHistory: [
        {
          name: 'Cloud Billing Modernization',
          role: 'Tech Lead',
          summary: 'Led cross-functional squad migrating ETL jobs to Python and Kubernetes.',
          technologies: ['Python', 'SQL', 'Kubernetes'],
          duration: '6 months',
        },
      ],
      careerInterests: ['Cloud Architecture', 'Platform Engineering'],
      resumeFileName: 'aarav_mehta_cv.txt',
      resumeText: [
        'Aarav Mehta',
        'aarav.demo@talentmirror.demo | +91-98765-43210',
        'SUMMARY: Operations Analyst with hidden depth in distributed cloud automation.',
        'EXPERIENCE:',
        '- Led a cross-functional squad of 5 engineers to migrate legacy billing pipelines to Kubernetes and Python.',
        '- Designed high-throughput PostgreSQL and SQL reporting dashboards reducing manual audit time by 60%.',
        '- Mentored 4 junior analysts on TypeScript scripting and Git workflows.',
      ].join('\n'),
      discoveredSkills: [
        {
          skillName: 'Kubernetes',
          canonicalSkill: 'Cloud Architecture',
          similarityScore: 0.89,
          category: 'technical' as const,
          confidence: 0.93,
          evidenceQuotation: 'migrate legacy billing pipelines to Kubernetes and Python',
          isHiddenFromTitle: true,
          status: 'hr_verified' as const,
        },
        {
          skillName: 'Cross-Functional Leadership',
          canonicalSkill: 'Cross-Functional Leadership',
          similarityScore: 1.0,
          category: 'leadership' as const,
          confidence: 0.91,
          evidenceQuotation: 'Led a cross-functional squad of 5 engineers',
          isHiddenFromTitle: true,
          status: 'employee_approved' as const,
        },
      ],
    },
    {
      fullName: 'Priya Nair',
      email: 'priya.demo@talentmirror.demo',
      department: 'Engineering',
      currentTitle: 'Frontend Developer',
      location: 'Remote',
      availabilityStatus: 'available' as const,
      bio: 'Building accessible React and TypeScript enterprise interfaces.',
      declaredSkills: [
        { name: 'React', level: 'expert' as const, yearsOfExperience: 5 },
        { name: 'TypeScript', level: 'expert' as const, yearsOfExperience: 4 },
      ],
      experience: [
        {
          company: 'TalentMirror Demo Corp',
          title: 'Frontend Developer',
          startDate: '2021-06',
          current: true,
          description: 'Architected design system in React and TypeScript.',
        },
      ],
      projectHistory: [
        {
          name: 'Cloud Billing Modernization',
          role: 'UI Lead',
          summary: 'Built real-time analytics views in React and TypeScript.',
          technologies: ['React', 'TypeScript', 'Tailwind'],
          duration: '6 months',
        },
      ],
      careerInterests: ['System Design', 'Frontend Architecture'],
      resumeFileName: 'priya_nair_resume.txt',
      resumeText: [
        'Priya Nair',
        'priya.demo@talentmirror.demo',
        'Frontend Developer specializing in React, TypeScript, and UI performance.',
        'Authored internal System Design RFCs for micro-frontends and accessibility compliance.',
      ].join('\n'),
      discoveredSkills: [
        {
          skillName: 'System Design',
          canonicalSkill: 'System Design',
          similarityScore: 1.0,
          category: 'technical' as const,
          confidence: 0.88,
          evidenceQuotation: 'Authored internal System Design RFCs for micro-frontends',
          isHiddenFromTitle: true,
          status: 'hr_verified' as const,
        },
      ],
    },
    {
      fullName: 'Rohan Kapoor',
      email: 'rohan.demo@talentmirror.demo',
      department: 'Engineering',
      currentTitle: 'QA Automation Lead',
      location: 'Pune',
      availabilityStatus: 'partially_available' as const,
      bio: 'Quality and DevOps engineer focused on CI/CD reliability.',
      declaredSkills: [
        { name: 'Node.js', level: 'advanced' as const, yearsOfExperience: 4 },
        { name: 'Docker', level: 'advanced' as const, yearsOfExperience: 3 },
      ],
      experience: [
        {
          company: 'TalentMirror Demo Corp',
          title: 'QA Automation Lead',
          startDate: '2020-04',
          current: true,
          description: 'Managed release pipelines and container orchestration.',
        },
      ],
      projectHistory: [
        {
          name: 'Telemetry Ingestion v2',
          role: 'Release Lead',
          summary: 'Built Docker and GitHub Actions CI/CD pipelines.',
          technologies: ['Node.js', 'Docker'],
          duration: '4 months',
        },
      ],
      careerInterests: ['DevOps & CI/CD', 'Platform Engineering'],
      resumeFileName: 'rohan_kapoor_cv.txt',
      resumeText: [
        'Rohan Kapoor',
        'rohan.demo@talentmirror.demo',
        'QA Automation Lead with hands-on Node.js, Docker, and DevOps & CI/CD pipeline ownership.',
        'Coordinated zero-downtime releases across 3 agile squads.',
      ].join('\n'),
      discoveredSkills: [
        {
          skillName: 'DevOps & CI/CD',
          canonicalSkill: 'DevOps & CI/CD',
          similarityScore: 1.0,
          category: 'technical' as const,
          confidence: 0.9,
          evidenceQuotation: 'hands-on Node.js, Docker, and DevOps & CI/CD pipeline ownership',
          isHiddenFromTitle: true,
          status: 'hr_verified' as const,
        },
      ],
    },
    {
      fullName: 'Sneha Iyer',
      email: 'sneha.demo@talentmirror.demo',
      department: 'Product',
      currentTitle: 'Product Specialist',
      location: 'Mumbai',
      availabilityStatus: 'available' as const,
      bio: 'Translating customer workflows into measurable product roadmaps.',
      declaredSkills: [
        { name: 'Product Strategy', level: 'advanced' as const, yearsOfExperience: 3 },
        { name: 'Stakeholder Management', level: 'expert' as const, yearsOfExperience: 4 },
      ],
      experience: [
        {
          company: 'TalentMirror Demo Corp',
          title: 'Product Specialist',
          startDate: '2022-03',
          current: true,
        },
      ],
      projectHistory: [
        {
          name: 'Cloud Billing Modernization',
          role: 'Product Owner',
          summary: 'Defined rollout milestones and SQL KPI dashboards.',
          technologies: ['SQL'],
          duration: '6 months',
        },
      ],
      careerInterests: ['AI Product Management', 'Data Analysis'],
      resumeFileName: 'sneha_iyer_cv.txt',
      resumeText: [
        'Sneha Iyer',
        'sneha.demo@talentmirror.demo',
        'Product Specialist experienced in Stakeholder Management, Product Strategy, and SQL KPI analysis.',
      ].join('\n'),
      discoveredSkills: [
        {
          skillName: 'SQL',
          canonicalSkill: 'SQL',
          similarityScore: 1.0,
          category: 'technical' as const,
          confidence: 0.84,
          evidenceQuotation: 'Product Strategy, and SQL KPI analysis',
          isHiddenFromTitle: true,
          status: 'ai_discovered' as const,
        },
      ],
    },
  ];

  const createdEmployees = [];

  for (const item of demoEmployeesData) {
    const empUser = await User.create({
      organizationId: demoOrg._id,
      fullName: item.fullName,
      email: item.email,
      passwordHash,
      role: 'employee',
      status: 'active',
    });

    const emp = await Employee.create({
      organizationId: demoOrg._id,
      userId: empUser._id,
      fullName: item.fullName,
      email: item.email,
      department: item.department,
      currentTitle: item.currentTitle,
      location: item.location,
      bio: item.bio,
      declaredSkills: item.declaredSkills,
      experience: item.experience,
      projectHistory: item.projectHistory,
      careerInterests: item.careerInterests,
      availabilityStatus: item.availabilityStatus,
      onboardingStatus: 'active',
      source: 'resume_upload',
      lastDiscoveryStatus: 'completed',
      lastDiscoveryAt: new Date(),
      invitedBy: hrUser._id,
      joinedAt: new Date(),
    });
    createdEmployees.push(emp);

    const storedName = `${crypto.randomUUID()}.txt`;
    const filePath = path.join(uploadDir, storedName);
    fs.writeFileSync(filePath, item.resumeText, 'utf8');
    const checksum = crypto.createHash('sha256').update(item.resumeText).digest('hex');

    await DocumentRecord.create({
      organizationId: demoOrg._id,
      employeeId: emp._id,
      uploadedBy: empUser._id,
      originalName: item.resumeFileName,
      storedName,
      storagePath: filePath,
      mimeType: 'text/plain',
      fileExtension: '.txt',
      sizeBytes: Buffer.byteLength(item.resumeText, 'utf8'),
      checksumSha256: checksum,
      processingStatus: 'processed',
      reviewStatus: 'confirmed',
      extractedText: item.resumeText,
      extractedProfile: {
        fullName: item.fullName,
        email: item.email,
        summary: item.resumeText.slice(0, 220),
        detectedKeywords: item.declaredSkills.map((s) => s.name),
      },
      reviewedBy: hrUser._id,
      reviewedAt: new Date(),
    });

    for (const ds of item.discoveredSkills) {
      await DiscoveredSkill.create({
        organizationId: demoOrg._id,
        employeeId: emp._id,
        skillName: ds.skillName,
        canonicalSkill: ds.canonicalSkill,
        similarityScore: ds.similarityScore,
        category: ds.category,
        confidence: ds.confidence,
        evidenceQuotation: ds.evidenceQuotation,
        sourceDocument: item.resumeFileName,
        isHiddenFromTitle: ds.isHiddenFromTitle,
        status: ds.status,
      });
    }
  }

  // Seed 2 realistic projects for Matching & Team Builder
  await Project.create([
    {
      organizationId: demoOrg._id,
      createdBy: hrUser._id,
      title: 'AI Cloud Platform Modernization',
      description: 'Modernize enterprise billing and analytics UI using TypeScript, React, SQL, and Kubernetes.',
      targetDepartment: 'Engineering',
      requiredSkills: [
        { name: 'TypeScript', priority: 'must_have' },
        { name: 'React', priority: 'must_have' },
        { name: 'Kubernetes', priority: 'must_have' },
        { name: 'SQL', priority: 'nice_to_have' },
      ],
      minExperienceYears: 3,
      duration: '6 months',
      teamSize: 2,
      availabilityExpectation: 'full_time',
      leadershipRequired: true,
      leadershipDetails: 'Cross-functional squad leadership required',
      status: 'confirmed',
    },
    {
      organizationId: demoOrg._id,
      createdBy: hrUser._id,
      title: 'Customer Telemetry & DevOps Pipeline',
      description: 'Scale Node.js, Docker, and SQL telemetry ingestion.',
      targetDepartment: 'Engineering',
      requiredSkills: [
        { name: 'Node.js', priority: 'must_have' },
        { name: 'Docker', priority: 'must_have' },
        { name: 'SQL', priority: 'nice_to_have' },
      ],
      minExperienceYears: 2,
      duration: '4 months',
      teamSize: 2,
      availabilityExpectation: 'part_time',
      leadershipRequired: false,
      status: 'confirmed',
    },
  ]);

  // Seed approved peer endorsement on shared project "Cloud Billing Modernization"
  await PeerEndorsement.create({
    organizationId: demoOrg._id,
    giverEmployeeId: createdEmployees[1]._id, // Priya
    recipientEmployeeId: createdEmployees[0]._id, // Aarav
    giverName: createdEmployees[1].fullName,
    recipientName: createdEmployees[0].fullName,
    skillName: 'Cross-Functional Leadership',
    normalizedSkillKey: 'cross-functional leadership',
    context: 'Aarav coordinated backend and frontend delivery smoothly during Cloud Billing Modernization.',
    growthSuggestion: 'Document the Kubernetes runbook for new hires.',
    visibility: 'recipient_and_hr',
    sharedProjects: ['Cloud Billing Modernization'],
    fraudFlags: [],
    moderationStatus: 'approved',
  });

  console.log('\n[Seed] Isolated Demo Environment Ready!');
  console.log('  Organization: TalentMirror Demo Corp');
  console.log('  HR Login:       hr.demo@talentmirror.demo  /  DemoPass123!');
  console.log('  Employee Login: aarav.demo@talentmirror.demo / DemoPass123!');
  console.log('  Employee Login: priya.demo@talentmirror.demo / DemoPass123!');
  await mongoose.disconnect();
}

seedDemoEnvironment().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
