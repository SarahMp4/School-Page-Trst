# Portal Estudiantil CECyTE N.L. - Código Completo

Portal web completo para CECyTE Nuevo León con:
- Registro e inicio de sesión (con hash de contraseñas)
- Dashboard con: re-inscripción, materias pendientes, horas de servicio social (0/480), horarios, grado
- Perfil editable con foto (base64), "Sobre mí", club, turno, rol (Estudiante / Prefecto / Maestro / etc.)
- Personalización de página por usuario (colores + modo oscuro) - solo visible para ti
- Todo guardado en MongoDB

## Cómo ejecutar (paso a paso)

1. **Instalar dependencias**
```bash
cd cecyte-portal
npm install
```

2. **Iniciar MongoDB** (local)
- Asegúrate de tener MongoDB corriendo localmente en `mongodb://localhost:27017`
- O usa MongoDB Atlas (cambia la variable MONGODB_URI)

3. **Crear usuario de prueba (recomendado)**
```bash
npm run seed
```
O visita: http://localhost:3000/seed-demo

**Credenciales de prueba:**
- ID: `CECYTE2026123`
- Contraseña: `demo123`

4. **Iniciar el servidor**
```bash
npm start
```

Abre en el navegador: **http://localhost:3000**

## Estructura del proyecto

```
cecyte-portal/
├── server.js              # Servidor Express + rutas
├── package.json
├── models/
│   └── User.js            # Modelo de usuario en MongoDB
├── views/
│   ├── index.ejs          # Página de bienvenida
│   ├── login.ejs
│   ├── register.ejs
│   ├── dashboard.ejs      # Todo el portal después de login
│   └── 404.ejs
├── public/                # Archivos estáticos (vacío por ahora)
└── README.md
```

## Características implementadas

✅ Registro con nombre, ID (matrícula), contraseña, rol, grado y turno  
✅ Login seguro con bcrypt  
✅ Dashboard completo con secciones:
   - Próximos eventos (re-inscripción, exámenes)
   - Materias pendientes (editables)
   - Horarios (tabla)
   - Horas de servicio social con barra de progreso + formulario para agregar horas
   - Perfil con foto, "Sobre mí", club, turno, rol
✅ Edición de perfil con subida de foto (se guarda como base64)
✅ Personalización de colores + modo oscuro (se guarda por usuario)
✅ Sesiones persistentes con MongoDB Store
✅ Diseño moderno con Bootstrap 5 + responsive

## Notas importantes

- Las fotos de perfil se guardan como **base64** en la base de datos (fácil, sin archivos).
- Todo es editable desde la interfaz (sin necesidad de admin).
- Para producción: agrega validaciones más fuertes, HTTPS, y posiblemente JWT en lugar de sesiones.
- El usuario demo tiene datos de ejemplo realistas para CECyTE.

¡Listo para entregar como proyecto escolar!

Desarrollado bajo Protocol Zero - Código completo y funcional.
[made by seraph]