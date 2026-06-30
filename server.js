const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cecyte_portal';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Conectado a MongoDB'))
  .catch(err => console.error('❌ Error MongoDB:', err));

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session setup with MongoDB store
app.use(session({
  secret: 'cecyte-nl-secret-key-2026-super-seguro',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGODB_URI,
    ttl: 14 * 24 * 60 * 60 // 14 days
  }),
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 14 } // 14 days
}));

// Multer for profile pic (memory storage -> base64)
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo imágenes permitidas'));
  }
});

// Auth middleware
function requireLogin(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.redirect('/login');
  }
}

// Routes

// Home / Landing
app.get('/', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('index', { title: 'CECyTE N.L. - Portal Estudiantil' });
});

// Register
app.get('/register', (req, res) => {
  res.render('register', { 
    title: 'Registro - CECyTE N.L.',
    error: null 
  });
});

app.post('/register', async (req, res) => {
  try {
    const { name, studentID, password, confirmPassword, role, grade, shift } = req.body;

    if (password !== confirmPassword) {
      return res.render('register', { title: 'Registro', error: 'Las contraseñas no coinciden' });
    }

    const existing = await User.findOne({ studentID });
    if (existing) {
      return res.render('register', { title: 'Registro', error: 'El ID de estudiante ya está registrado' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = new User({
      name,
      studentID,
      password: hashedPassword,
      role: role || 'Estudiante',
      grade: grade || '5to Semestre',
      shift: shift || 'Matutino'
    });

    await newUser.save();

    // Auto login after register
    req.session.userId = newUser._id;
    req.session.user = {
      id: newUser._id,
      name: newUser.name,
      studentID: newUser.studentID,
      role: newUser.role
    };

    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    res.render('register', { title: 'Registro', error: 'Error al registrar. Intenta de nuevo.' });
  }
});

// Login
app.get('/login', (req, res) => {
  res.render('login', { 
    title: 'Iniciar Sesión - CECyTE N.L.',
    error: null 
  });
});

app.post('/login', async (req, res) => {
  try {
    const { studentID, password } = req.body;

    const user = await User.findOne({ studentID });
    if (!user) {
      return res.render('login', { title: 'Login', error: 'ID de estudiante no encontrado' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.render('login', { title: 'Login', error: 'Contraseña incorrecta' });
    }

    req.session.userId = user._id;
    req.session.user = {
      id: user._id,
      name: user.name,
      studentID: user.studentID,
      role: user.role
    };

    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    res.render('login', { title: 'Login', error: 'Error al iniciar sesión' });
  }
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

// Dashboard
app.get('/dashboard', requireLogin, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) return res.redirect('/logout');

    // Default future info (can be moved to DB later)
    const futureInfo = {
      reEnrollment: {
        title: "Re-inscripción 2026-2027",
        date: "15 de Agosto 2026",
        status: "Abierta",
        description: "Proceso de re-inscripción para el próximo ciclo escolar. Documentos requeridos: acta de nacimiento, CURP, comprobante de domicilio."
      },
      exams: {
        title: "Exámenes Extraordinarios",
        date: "20-25 de Julio 2026",
        status: "Próximamente",
        description: "Inscripción abierta hasta el 10 de Julio."
      }
    };

    res.render('dashboard', {
      title: 'Dashboard - CECyTE N.L.',
      user: user,
      futureInfo: futureInfo
    });
  } catch (err) {
    console.error(err);
    res.redirect('/logout');
  }
});

// Profile update (AJAX friendly + form)
app.post('/profile/update', requireLogin, upload.single('profilePic'), async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { aboutMe, club, shift, role, grade, themePrimary, themeAccent, darkMode } = req.body;

    if (aboutMe !== undefined) user.aboutMe = aboutMe;
    if (club !== undefined) user.club = club;
    if (shift !== undefined) user.shift = shift;
    if (role !== undefined) user.role = role;
    if (grade !== undefined) user.grade = grade;

    // Theme customization
    if (themePrimary) user.theme.primaryColor = themePrimary;
    if (themeAccent) user.theme.accentColor = themeAccent;
    if (darkMode !== undefined) user.theme.darkMode = darkMode === 'true' || darkMode === true;

    // Profile picture as base64
    if (req.file) {
      const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      user.profilePic = base64;
    }

    await user.save();

    // Update session
    req.session.user.name = user.name;
    req.session.user.role = user.role;

    res.json({ success: true, message: 'Perfil actualizado correctamente', user: user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar perfil' });
  }
});

// Add / Log service hours
app.post('/service/add-hours', requireLogin, async (req, res) => {
  try {
    const { hours } = req.body;
    const user = await User.findById(req.session.userId);
    
    user.serviceHours = Math.min(480, (user.serviceHours || 0) + parseInt(hours || 0));
    await user.save();

    res.json({ 
      success: true, 
      newHours: user.serviceHours,
      message: `Se agregaron ${hours} horas. Total: ${user.serviceHours}/480`
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar horas' });
  }
});

// Update subjects needed (simple replace)
app.post('/academic/update-subjects', requireLogin, async (req, res) => {
  try {
    const { subjects } = req.body; // comma separated or array
    const user = await User.findById(req.session.userId);
    
    if (typeof subjects === 'string') {
      user.subjectsNeeded = subjects.split(',').map(s => s.trim()).filter(Boolean);
    } else if (Array.isArray(subjects)) {
      user.subjectsNeeded = subjects;
    }
    
    await user.save();
    res.json({ success: true, subjects: user.subjectsNeeded });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar materias' });
  }
});

// Get current user data (for AJAX)
app.get('/api/user', requireLogin, async (req, res) => {
  const user = await User.findById(req.session.userId).select('-password');
  res.json(user);
});

// Seed demo data route (for development)
app.get('/seed-demo', async (req, res) => {
  try {
    const existing = await User.findOne({ studentID: 'CECYTE2026123' });
    if (existing) {
      return res.send('Demo user already exists. Login with ID: CECYTE2026123 | Password: demo123');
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
    res.send('✅ Usuario demo creado exitosamente!<br><br><strong>Credenciales:</strong><br>ID: CECYTE2026123<br>Contraseña: demo123<br><br>Ahora puedes iniciar sesión.');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al crear usuario demo: ' + err.message);
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Página no encontrada' });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor CECyTE Portal corriendo en http://localhost:${PORT}`);
  console.log(`📌 Ve a http://localhost:${PORT}/seed-demo para crear usuario de prueba`);
});