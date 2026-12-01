import bcrypt from 'bcrypt';
import sequelize from '../config/database.js';
import User from '../model/user.js';

const DEFAULT_ADMIN = {
  name: process.env.ADMIN_NAME || 'EduPath Admin',
  email: process.env.ADMIN_EMAIL || 'admin@edupath.edu.kh',
  password: process.env.ADMIN_PASSWORD || 'Admin12345!',
  phone: process.env.ADMIN_PHONE || '012000000',
};

async function seedAdmin() {
  try {
    await sequelize.authenticate();

    const password_hash = await bcrypt.hash(DEFAULT_ADMIN.password, 10);
    const existing = await User.findOne({ where: { email: DEFAULT_ADMIN.email } });

    if (existing) {
      await existing.update({
        name: DEFAULT_ADMIN.name,
        password_hash,
        role: 'admin',
        phone: DEFAULT_ADMIN.phone,
        isEmailVerified: true,
      });
      console.log(`Updated existing admin account: ${DEFAULT_ADMIN.email}`);
    } else {
      await User.create({
        name: DEFAULT_ADMIN.name,
        email: DEFAULT_ADMIN.email,
        password_hash,
        role: 'admin',
        phone: DEFAULT_ADMIN.phone,
        isEmailVerified: true,
      });
      console.log(`Created default admin account: ${DEFAULT_ADMIN.email}`);
    }
  } catch (error) {
    console.error('Failed to seed admin account:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seedAdmin();
