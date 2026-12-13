const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { Organization, User } = require('../models');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12;

function serializeUser(userDoc) {
  const org =
    userDoc.organization && typeof userDoc.organization === 'object'
      ? {
          id: String(userDoc.organization._id),
          name: userDoc.organization.name,
          description: userDoc.organization.description || '',
        }
      : { id: String(userDoc.organization) };

  return {
    id: String(userDoc._id),
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    organization: org,
    createdAt: userDoc.createdAt,
  };
}

function signAuthToken(userDoc) {
  const orgId =
    userDoc.organization && userDoc.organization._id
      ? String(userDoc.organization._id)
      : String(userDoc.organization);

  return jwt.sign(
    {
      sub: String(userDoc._id),
      org: orgId,
      role: userDoc.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function registerUser({ name, email, password, organizationName }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail }).lean();

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const organization = await Organization.create({
    name: organizationName.trim(),
  });

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
      organization: organization._id,
    });
  } catch (err) {
    // Clean up orphaned organization if user creation fails
    await Organization.deleteOne({ _id: organization._id }).catch(() => {});
    throw err;
  }

  user.organization = organization;
  const token = signAuthToken(user);

  return {
    user: serializeUser(user),
    token,
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail })
    .select('+passwordHash')
    .populate('organization');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);

  return {
    user: serializeUser(user),
    token,
  };
}

module.exports = {
  registerUser,
  loginUser,
  serializeUser,
  signAuthToken,
};
