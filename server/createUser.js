const mongoose = require('mongoose');
const dotenv = require('dotenv');
const logger = require('./src/config/logger');
const User = require('./src/models/userModel');

// Load env vars
dotenv.config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.DATABASE_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    //console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

const createUser = async (name, email, password) => {
  await connectDB();

  try {
    const user = new User({ name, email, password, passwordConfirm: password });
    await user.save();
    //console.log('User created successfully!');
  } catch (error) {
    logger.error('Error creating user:', error.message);
  } finally {
    mongoose.disconnect();
    //console.log('MongoDB disconnected');
  }
};

const [name, email, password] = process.argv.slice(2);

if (!name || !email || !password) {
  //console.log('Please provide name, email, and password as arguments.');
  //console.log('Usage: node createUser.js <name> <email> <password>');
  process.exit(1);
}

createUser(name, email, password);
