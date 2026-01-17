# Sistema CRUD de Biblioteca

Sistema completo de gestión de biblioteca con SQLite que permite administrar usuarios, libros y préstamos.

## 📚 Descripción del Código

Este proyecto es una aplicación web full-stack construida con Node.js y Express.js que utiliza SQLite como base de datos. El código principal se encuentra en `server.js`.

## 🔌 Conexión a SQLite

La conexión a la base de datos SQLite se establece en `server.js` usando el módulo `sqlite3`:

```14:21:server.js
// Conectar a la base de datos
const db = new sqlite3.Database('./biblioteca.bd', (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite');
  }
});
```

**Detalles importantes:**
- Se crea una instancia de `sqlite3.Database` apuntando al archivo `./biblioteca.bd`
- La conexión se mantiene abierta durante toda la ejecución del servidor
- Se cierra automáticamente al recibir la señal `SIGINT` (Ctrl+C)

### Cierre de la conexión

```423:432:server.js
// Cerrar conexión a la base de datos al terminar
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Conexión a la base de datos cerrada.');
    process.exit(0);
  });
});
```

## 📡 Operaciones con SQLite

El código realiza operaciones CRUD (Create, Read, Update, Delete) sobre tres tablas: USUARIO, LIBRO y PRESTAMO.

### Métodos SQLite utilizados

1. **`db.all()`** - Obtiene múltiples filas (SELECT que devuelve varios resultados)
2. **`db.get()`** - Obtiene una sola fila (SELECT que devuelve un resultado único)
3. **`db.run()`** - Ejecuta comandos que modifican datos (INSERT, UPDATE, DELETE)

### 1. Operaciones con USUARIOS

#### Obtener todos los usuarios (GET)

```26:34:server.js
// Obtener todos los usuarios
app.get('/api/usuarios', (req, res) => {
  db.all('SELECT * FROM USUARIO ORDER BY usuario_id DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});
```

#### Obtener un usuario por ID (GET)

```37:50:server.js
// Obtener un usuario por ID
app.get('/api/usuarios/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM USUARIO WHERE usuario_id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    res.json(row);
  });
});
```

#### Crear un nuevo usuario (POST)

```52:148:server.js
// Crear un nuevo usuario
app.post('/api/usuarios', (req, res) => {
  const { userName, correo, telefono, fecha_registro, estatus } = req.body;
  
  // Usar transacción para asegurar consistencia
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Obtener el siguiente ID disponible (ignorando NULLs)
    db.get('SELECT COALESCE(MAX(CAST(usuario_id AS INTEGER)), 0) + 1 as nextId FROM USUARIO WHERE usuario_id IS NOT NULL', [], (err, row) => {
      // ... cálculo del siguiente ID ...
      
      function insertarUsuario(nextId) {
        // ... validaciones y preparación de datos ...
        
        db.run(
          'INSERT INTO USUARIO (usuario_id, userName, correo, telefono, fecha_registro, estatus) VALUES (CAST(? AS INTEGER), ?, ?, ?, ?, ?)',
          [nextId, userName, correo, telefono, fechaRegistro, estatusValue],
          function(err) {
            // ... manejo de errores y verificación post-inserción ...
          }
        );
      }
    });
  });
});
```

**Características importantes:**
- Usa transacciones (`BEGIN TRANSACTION` / `COMMIT` / `ROLLBACK`) para garantizar consistencia
- Calcula manualmente el siguiente ID disponible antes de insertar
- Verifica la inserción después de crear el registro
- Usa `CAST(? AS INTEGER)` para forzar que el ID sea un número entero

#### Actualizar un usuario (PUT)

```150:170:server.js
// Actualizar un usuario
app.put('/api/usuarios/:id', (req, res) => {
  const { id } = req.params;
  const { userName, correo, telefono, fecha_registro, estatus } = req.body;
  
  db.run(
    'UPDATE USUARIO SET userName = ?, correo = ?, telefono = ?, fecha_registro = ?, estatus = ? WHERE usuario_id = ?',
    [userName, correo, telefono, fecha_registro, estatus, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: 'Usuario no encontrado' });
        return;
      }
      res.json({ message: 'Usuario actualizado exitosamente' });
    }
  );
});
```

#### Eliminar un usuario (DELETE)

```172:187:server.js
// Eliminar un usuario
app.delete('/api/usuarios/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM USUARIO WHERE usuario_id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    res.json({ message: 'Usuario eliminado exitosamente' });
  });
});
```

### 2. Operaciones con LIBROS

Las operaciones con libros siguen el mismo patrón que los usuarios:

- **GET /api/libros** - Obtiene todos los libros usando `db.all()`
- **GET /api/libros/:id** - Obtiene un libro por ID usando `db.get()`
- **POST /api/libros** - Crea un nuevo libro calculando el siguiente `libro_id` y usando `db.run()` con INSERT
- **PUT /api/libros/:id** - Actualiza un libro usando `db.run()` con UPDATE
- **DELETE /api/libros/:id** - Elimina un libro usando `db.run()` con DELETE

### 3. Operaciones con PRESTAMOS

Las operaciones con préstamos incluyen JOINs para obtener información relacionada:

#### Obtener todos los préstamos (con JOIN)

```287:313:server.js
// Obtener todos los préstamos con información de usuario y libro
app.get('/api/prestamos', (req, res) => {
  const query = `
    SELECT 
      p.prestamo_id,
      p.usuario_id,
      p.libro_id,
      p.fecha_prestamo,
      p.fecha_devolucion,
      u.userName as usuario_nombre,
      u.correo as usuario_correo,
      l.titulo as libro_titulo,
      l.autor as libro_autor
    FROM PRESTAMO p
    LEFT JOIN USUARIO u ON p.usuario_id = u.usuario_id
    LEFT JOIN LIBRO l ON p.libro_id = l.libro_id
    ORDER BY p.prestamo_id DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});
```

**Características:**
- Usa `LEFT JOIN` para combinar información de las tablas USUARIO y LIBRO
- Retorna datos enriquecidos con nombres de usuario y títulos de libros

Las demás operaciones (GET por ID, POST, PUT, DELETE) siguen el mismo patrón que las anteriores.

## 🗄️ Estructura de la Base de Datos

### Tabla USUARIO
- `usuario_id` (INT PRIMARY KEY)
- `userName` (VARCHAR(100))
- `correo` (VARCHAR(100))
- `telefono` (VARCHAR(15))
- `fecha_registro` (DATE)
- `estatus` (BOOLEAN DEFAULT 1)

### Tabla LIBRO
- `libro_id` (INT PRIMARY KEY)
- `titulo` (VARCHAR(150))
- `autor` (VARCHAR(100))
- `isbn` (VARCHAR(20))
- `anio_publicacion` (INT)
- `categoria` (VARCHAR(50))

### Tabla PRESTAMO
- `prestamo_id` (INT PRIMARY KEY)
- `usuario_id` (INT) - FOREIGN KEY
- `libro_id` (INT) - FOREIGN KEY
- `fecha_prestamo` (DATE)
- `fecha_devolucion` (DATE)

## 🚀 Instalación y Uso

### Instalar dependencias:
```bash
npm install
```

### Iniciar el servidor:
```bash
npm start
```

O en modo desarrollo (con auto-reload):
```bash
npm run dev
```

### Abrir en el navegador:
```
http://localhost:3000
```

## 📋 API Endpoints

### Usuarios
- `GET /api/usuarios` - Obtener todos los usuarios
- `GET /api/usuarios/:id` - Obtener un usuario
- `POST /api/usuarios` - Crear usuario
- `PUT /api/usuarios/:id` - Actualizar usuario
- `DELETE /api/usuarios/:id` - Eliminar usuario

### Libros
- `GET /api/libros` - Obtener todos los libros
- `GET /api/libros/:id` - Obtener un libro
- `POST /api/libros` - Crear libro
- `PUT /api/libros/:id` - Actualizar libro
- `DELETE /api/libros/:id` - Eliminar libro

### Préstamos
- `GET /api/prestamos` - Obtener todos los préstamos (con JOINs)
- `GET /api/prestamos/:id` - Obtener un préstamo (con JOINs)
- `POST /api/prestamos` - Crear préstamo
- `PUT /api/prestamos/:id` - Actualizar préstamo
- `DELETE /api/prestamos/:id` - Eliminar préstamo

## 🛠️ Tecnologías Utilizadas

- **Node.js** - Entorno de ejecución
- **Express.js** - Framework web
- **SQLite3** - Base de datos relacional
- **HTML5/CSS3/JavaScript** - Frontend (archivos estáticos en `/public`)
