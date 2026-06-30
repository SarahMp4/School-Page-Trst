const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cecyte_portal';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Conectado a MongoDB');

    const existing = await User.findOne({ studentID: 'CECYTE2026123' });
    if (existing) {
      console.log('Usuario demo ya existe. ID: CECYTE2026123 | Pass: demo123');
      process.exit(0);
    }

    const demoUser = new User({
      name: "María González Pérez",
      studentID: "CECYTE2026123",
      password: await bcrypt.hash("demo123", 12),
      role: "Estudiante",
      grade: "6to Semestre - TSU en Programación",
      shift: "Matutino",
      club: "Club de Robótica y Programación",
      aboutMe: "Estudiante apasionada por la inteligencia artificial y el desarrollo web. Me encanta participar en hackathons y proyectos comunitarios.",
      serviceHours: 245,
      subjectsNeeded: ["Cálculo Diferencial", "Física III", "Inglés Técnico Avanzado"],
      schedule: [
        { day: "Lunes", time: "07:00 - 08:40", subject: "Matemáticas Avanzadas", teacher: "Prof. Carlos Ramírez", classroom: "A-205" },
        { day: "Lunes", time: "08:50 - 10:30", subject: "Programación Web", teacher: "Prof. Ana López", classroom: "Lab-3" },
        { day: "Martes", time: "07:00 - 08:40", subject: "Física III", teacher: "Prof. Jorge Mendoza", classroom: "B-112" },
        { day: "Miércoles", time: "09:00 - 12:00", subject: "Servicio Social / Prácticas", teacher: "Coordinación", classroom: "Externo" },
        { day: "Jueves", time: "07:00 - 08:40", subject: "Inglés Técnico", teacher: "Prof. Laura Sánchez", classroom: "A-110" },
        { day: "Viernes", time: "07:00 - 08:40", subject: "Ética y Valores", teacher: "Prof. Roberto Díaz", classroom: "A-301" }
      ],
      theme: {
        primaryColor: "#0d6efd",
        accentColor: "#6610f2",
        darkMode: false
      }
    });

    await demoUser.save();
    console.log('✅ Usuario demo creado exitosamente!');
    console.log('ID: CECYTE2026123');
    console.log('Contraseña: demo123');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

seed();