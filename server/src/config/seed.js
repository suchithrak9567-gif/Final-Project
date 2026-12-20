import bcrypt from 'bcryptjs';
import { Department } from '../models/Department.js';
import { ROLES, User } from '../models/User.js';
import { connectDB } from './db.js';
import { env } from './env.js';

export const SEED_DEPARTMENTS = [
  {
    code: 'dept_pwd',
    name: 'Public Works & Roads (PWD)',
    shortName: 'PWD',
    supportedCategories: ['road_damage'],
    active: true,
  },
  {
    code: 'dept_municipal',
    name: 'Municipal Sanitation',
    shortName: 'Municipal',
    supportedCategories: ['garbage'],
    active: true,
  },
  {
    code: 'dept_electricity',
    name: 'Electricity & Streetlights',
    shortName: 'Electricity',
    supportedCategories: ['streetlight'],
    active: true,
  },
  {
    code: 'dept_water',
    name: 'Water Supply & Drainage',
    shortName: 'Water',
    supportedCategories: ['water_leakage'],
    active: true,
  },
];

const SEED_OFFICERS = [
  {
    name: 'Arjun Menon',
    email: 'officer.pwd@civicsense.gov',
    departmentId: 'dept_pwd',
    area: 'Central Zone',
    avatarInitials: 'AM',
  },
  {
    name: 'Priya Nair',
    email: 'officer.sanitation@civicsense.gov',
    departmentId: 'dept_municipal',
    area: 'East Zone',
    avatarInitials: 'PN',
  },
  {
    name: 'Vikram Rao',
    email: 'officer.water@civicsense.gov',
    departmentId: 'dept_water',
    area: 'North Zone',
    avatarInitials: 'VR',
  },
  {
    name: 'Sneha Kulkarni',
    email: 'officer.electric@civicsense.gov',
    departmentId: 'dept_electricity',
    area: 'South Zone',
    avatarInitials: 'SK',
  },
];

/**
 * Seeds departments, the initial Admin account, and Department Officers (idempotent).
 * Does NOT insert fake citizen reports.
 */
export async function ensureSeedData() {
  for (const dept of SEED_DEPARTMENTS) {
    await Department.updateOne(
      { code: dept.code },
      { $setOnInsert: dept },
      { upsert: true }
    );
  }

  const adminExists = await User.findOne({ email: env.seedAdminEmail.toLowerCase() });
  if (!adminExists) {
    const adminHash = await bcrypt.hash(env.seedAdminPassword, 10);
    await User.create({
      name: 'Admin Supervisor',
      email: env.seedAdminEmail.toLowerCase(),
      passwordHash: adminHash,
      role: ROLES.ADMIN,
      area: 'City Command Center',
      avatarInitials: 'AS',
    });
  }

  const officerHash = await bcrypt.hash(env.seedOfficerPassword, 10);
  for (const off of SEED_OFFICERS) {
    const exists = await User.findOne({ email: off.email });
    if (!exists) {
      await User.create({
        ...off,
        passwordHash: officerHash,
        role: ROLES.OFFICER,
      });
    }
  }
}

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/src/config/seed.js');

if (isDirectRun) {
  connectDB()
    .then(async () => {
      await ensureSeedData();
      console.log('CivicSense seed complete (Departments, Admin, Officers).');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
