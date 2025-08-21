const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Initialize default admin user
const initializeAdmin = async () => {
  try {
    const adminExists = await User.findOne({ username: 'Admin' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('Santhiya21$$', 10);
      const adminUser = new User({
        username: 'Admin',
        password: hashedPassword,
        email: 'admin@Santhiya.com',
        name: 'Administrator',
        isAdmin: true
      });
      await adminUser.save();
      console.log('Default admin user created');
    }
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
};

module.exports = {
  initializeAdmin
};
