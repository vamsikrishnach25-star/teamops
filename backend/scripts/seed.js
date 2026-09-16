/**
 * TeamOps — database seed script
 *
 * Recreates the four demo accounts (admin / manager / contributor / viewer)
 * with known passwords, plus the sample projects and tasks used in the
 * internship report screenshots.
 *
 * Usage, from the backend/ directory:
 *
 *   node scripts/seed.js
 *
 * Reads MONGO_URI from backend/.env. Override the shared demo password with:
 *
 *   SEED_PASSWORD=YourPassword123 node scripts/seed.js
 *
 * The script removes any existing @teamops.com demo accounts and the two demo
 * projects (with their tasks) before recreating them, so it is safe to re-run.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const PASSWORD = process.env.SEED_PASSWORD || 'Teamops@2026';

const USERS = [
  { name: 'Vamsi Krishna', email: 'admin@teamops.com', role: 'admin' },
  { name: 'Manager User', email: 'manager@teamops.com', role: 'manager' },
  { name: 'Contributor User', email: 'contributor@teamops.com', role: 'contributor' },
  { name: 'Viewer User', email: 'viewer@teamops.com', role: 'viewer' },
];

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('\n  MONGO_URI is not set. Add it to backend/.env and try again.\n');
    process.exit(1);
  }

  console.log('\n  Connecting to MongoDB...');
  await mongoose.connect(uri);
  console.log('  Connected.\n');

  // ---- clean out previous demo data -------------------------------------
  const emails = USERS.map((u) => u.email);
  const oldUsers = await User.find({ email: { $in: emails } }).select('_id');
  const oldUserIds = oldUsers.map((u) => u._id);

  const projectNames = ['DRDO Internal Dashboard', 'ASL_MANAGEMENT'];
  const oldProjects = await Project.find({ name: { $in: projectNames } }).select('_id');
  const oldProjectIds = oldProjects.map((p) => p._id);

  await Task.deleteMany({
    $or: [{ project: { $in: oldProjectIds } }, { createdBy: { $in: oldUserIds } }],
  });
  await Project.deleteMany({ _id: { $in: oldProjectIds } });
  await User.deleteMany({ _id: { $in: oldUserIds } });
  console.log('  Cleared previous demo data.');

  // ---- users -------------------------------------------------------------
  const hashed = await bcrypt.hash(PASSWORD, 10);
  const created = await User.insertMany(
    USERS.map((u) => ({ ...u, password: hashed }))
  );

  const byRole = Object.fromEntries(created.map((u) => [u.role, u]));
  const { admin, manager, contributor, viewer } = byRole;
  console.log(`  Created ${created.length} users.`);

  // ---- projects ----------------------------------------------------------
  // Viewer is deliberately left out of both projects, so the viewer account
  // shows an empty board (matching Fig 8 in the report).
  const [mainProject, aslProject] = await Project.insertMany([
    {
      name: 'DRDO Internal Dashboard',
      description: 'Internal workflow and reporting dashboard for ASL technical teams.',
      status: 'active',
      createdBy: admin._id,
      members: [admin._id, manager._id, contributor._id],
    },
    {
      name: 'ASL_MANAGEMENT',
      description: 'Laboratory management and coordination workstream.',
      status: 'active',
      createdBy: admin._id,
      members: [admin._id, manager._id],
    },
  ]);
  console.log('  Created 2 projects.');

  // ---- tasks -------------------------------------------------------------
  await Task.insertMany([
    {
      title: 'Design admin user management UI',
      description: 'Build the admin panel table with inline role dropdowns.',
      status: 'todo',
      priority: 'medium',
      project: mainProject._id,
      assignedTo: manager._id,
      createdBy: admin._id,
    },
    {
      title: 'Set up reporting dashboard API',
      description: 'Expose the three aggregation-backed report endpoints.',
      status: 'in-progress',
      priority: 'high',
      project: mainProject._id,
      assignedTo: contributor._id,
      createdBy: admin._id,
    },
    {
      title: 'Review RBAC permissions matrix',
      description: 'Confirm route, ownership and field-level rules for all four roles.',
      status: 'in-progress',
      priority: 'low',
      project: mainProject._id,
      assignedTo: manager._id,
      createdBy: admin._id,
    },
    {
      title: 'Fix task status dropdown styling',
      description: 'Align the status select control with the dark theme.',
      status: 'in-progress',
      priority: 'medium',
      project: mainProject._id,
      assignedTo: contributor._id,
      createdBy: manager._id,
    },
    {
      title: 'Wiring',
      description: 'Harness and interconnect layout review.',
      status: 'in-progress',
      priority: 'high',
      project: aslProject._id,
      createdBy: admin._id,
    },
    {
      title: 'Write unit tests for auth middleware',
      description: 'Cover token verification and role-check middleware.',
      status: 'done',
      priority: 'high',
      project: mainProject._id,
      assignedTo: contributor._id,
      createdBy: admin._id,
    },
  ]);
  console.log('  Created 6 tasks.\n');

  // ---- summary -----------------------------------------------------------
  console.log('  Seed complete. Sign in with any of these accounts:\n');
  for (const u of USERS) {
    console.log(`    ${u.role.padEnd(12)} ${u.email.padEnd(26)} ${PASSWORD}`);
  }
  console.log('');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch(async (err) => {
  console.error('\n  Seed failed:', err.message, '\n');
  try {
    await mongoose.disconnect();
  } catch (_) {
    /* ignore */
  }
  process.exit(1);
});
