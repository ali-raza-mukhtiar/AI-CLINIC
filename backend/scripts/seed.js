import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Patient from '../models/Patient.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-clinic');
    
    const adminExists = await User.findOne({ email: 'admin@clinic.com' });
    if (adminExists) {
      console.log('Admin already exists');
      process.exit(0);
      return;
    }

    const admin = await User.create({
      name: 'Admin',
      email: 'admin@clinic.com',
      password: 'admin123',
      role: 'admin',
      subscriptionPlan: 'pro'
    });

    await User.create({
      name: 'Dr. Ahmed',
      email: 'doctor@clinic.com',
      password: 'doctor123',
      role: 'doctor',
      specialization: 'General Physician',
      subscriptionPlan: 'pro'
    });

    await User.create({
      name: 'Receptionist',
      email: 'receptionist@clinic.com',
      password: 'recep123',
      role: 'receptionist',
      subscriptionPlan: 'free'
    });

    const patientUser = await User.create({
      name: 'John Patient',
      email: 'patient@clinic.com',
      password: 'patient123',
      role: 'patient',
      subscriptionPlan: 'free'
    });

    await Patient.create({
      name: 'John Patient',
      age: 35,
      gender: 'male',
      contact: '+1234567890',
      email: 'patient@clinic.com',
      userId: patientUser._id,
      createdBy: admin._id
    });

    console.log('Seed data created successfully!');
    console.log('Admin: admin@clinic.com / admin123');
    console.log('Doctor: doctor@clinic.com / doctor123');
    console.log('Receptionist: receptionist@clinic.com / recep123');
    console.log('Patient: patient@clinic.com / patient123');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedAdmin();
