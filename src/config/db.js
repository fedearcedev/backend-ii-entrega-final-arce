import mongoose from 'mongoose';
import config from './config.js';

export const connectDB = async () => {
  if (config.persistence !== 'mongo') {
    console.log(`Persistencia "${config.persistence}": no se conecta a MongoDB`);
    return;
  }
  try {
    await mongoose.connect(config.mongoUrl);
    console.log('MongoDB conectado correctamente');
  } catch (error) {
    console.error('Error al conectar con MongoDB:', error.message);
    process.exit(1);
  }
};
