const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Conectar a la base de datos
const db = new sqlite3.Database('./biblioteca.bd', (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite');
  }
});

// ==================== RUTAS PARA USUARIOS ====================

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

// Crear un nuevo usuario
app.post('/api/usuarios', (req, res) => {
  const { userName, correo, telefono, fecha_registro, estatus } = req.body;
  
  // Usar transacción para asegurar consistencia
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Obtener el siguiente ID disponible (ignorando NULLs)
    db.get('SELECT COALESCE(MAX(CAST(usuario_id AS INTEGER)), 0) + 1 as nextId FROM USUARIO WHERE usuario_id IS NOT NULL', [], (err, row) => {
      if (err) {
        db.run('ROLLBACK');
        console.error('Error al obtener siguiente ID:', err);
        res.status(500).json({ error: err.message });
        return;
      }
      
      // Calcular el siguiente ID
      let nextId = 1;
      if (row && row.nextId !== null && row.nextId !== undefined) {
        nextId = parseInt(row.nextId, 10);
        if (isNaN(nextId) || nextId <= 0) {
          // Respaldo: usar el máximo rowid + 1
          db.get('SELECT COALESCE(MAX(rowid), 0) + 1 as maxRowId FROM USUARIO', [], (err2, row2) => {
            if (!err2 && row2 && row2.maxRowId) {
              nextId = parseInt(row2.maxRowId, 10);
            }
            insertarUsuario(nextId);
          });
          return;
        }
      }
      
      insertarUsuario(nextId);
    });
    
    function insertarUsuario(nextId) {
      // Asegurar que nextId sea un número entero válido
      nextId = Math.floor(Number(nextId));
      if (isNaN(nextId) || nextId <= 0) {
        nextId = 1;
      }
      
      console.log('Insertando usuario con ID:', nextId, 'Tipo:', typeof nextId);
      
      // Insertar con el ID calculado - forzar como INTEGER
      const fechaRegistro = fecha_registro || new Date().toISOString().split('T')[0];
      const estatusValue = estatus !== undefined ? (estatus ? 1 : 0) : 1;
      
      db.run(
        'INSERT INTO USUARIO (usuario_id, userName, correo, telefono, fecha_registro, estatus) VALUES (CAST(? AS INTEGER), ?, ?, ?, ?, ?)',
        [nextId, userName, correo, telefono, fechaRegistro, estatusValue],
        function(err) {
          if (err) {
            db.run('ROLLBACK');
            console.error('Error al insertar usuario:', err);
            res.status(500).json({ error: err.message });
            return;
          }
          
          const insertedRowId = this.lastID;
          
          // Verificar que se insertó correctamente
          db.get('SELECT usuario_id FROM USUARIO WHERE rowid = ?', [insertedRowId], (err2, insertedRow) => {
            if (err2) {
              db.run('ROLLBACK');
              console.error('Error al verificar inserción:', err2);
              res.status(500).json({ error: err2.message });
              return;
            }
            
            console.log('Usuario insertado - rowid:', insertedRowId, 'usuario_id:', insertedRow?.usuario_id);
            
            // Si el usuario_id es NULL o diferente, actualizarlo
            if (!insertedRow || insertedRow.usuario_id === null || insertedRow.usuario_id !== nextId) {
              db.run('UPDATE USUARIO SET usuario_id = CAST(? AS INTEGER) WHERE rowid = ?', [nextId, insertedRowId], (err3) => {
                if (err3) {
                  db.run('ROLLBACK');
                  console.error('Error al actualizar usuario_id:', err3);
                  res.status(500).json({ error: err3.message });
                  return;
                }
                db.run('COMMIT');
                console.log('usuario_id actualizado y confirmado:', nextId);
                res.json({ id: nextId, message: 'Usuario creado exitosamente' });
              });
            } else {
              db.run('COMMIT');
              console.log('Usuario creado exitosamente con ID:', nextId);
              res.json({ id: nextId, message: 'Usuario creado exitosamente' });
            }
          });
        }
      );
    }
  });
});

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

// ==================== RUTAS PARA LIBROS ====================

// Obtener todos los libros
app.get('/api/libros', (req, res) => {
  db.all('SELECT * FROM LIBRO ORDER BY libro_id DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Obtener un libro por ID
app.get('/api/libros/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM LIBRO WHERE libro_id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Libro no encontrado' });
      return;
    }
    res.json(row);
  });
});

// Crear un nuevo libro
app.post('/api/libros', (req, res) => {
  const { titulo, autor, isbn, anio_publicacion, categoria } = req.body;
  
  // Primero obtener el siguiente ID disponible (ignorando NULLs)
  db.get('SELECT COALESCE(MAX(CAST(libro_id AS INTEGER)), 0) + 1 as nextId FROM LIBRO WHERE libro_id IS NOT NULL', [], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const nextId = row ? row.nextId : 1;
    
    // Insertar con el ID calculado
    db.run(
      'INSERT INTO LIBRO (libro_id, titulo, autor, isbn, anio_publicacion, categoria) VALUES (?, ?, ?, ?, ?, ?)',
      [nextId, titulo, autor, isbn, anio_publicacion, categoria],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ id: nextId, message: 'Libro creado exitosamente' });
      }
    );
  });
});

// Actualizar un libro
app.put('/api/libros/:id', (req, res) => {
  const { id } = req.params;
  const { titulo, autor, isbn, anio_publicacion, categoria } = req.body;
  
  db.run(
    'UPDATE LIBRO SET titulo = ?, autor = ?, isbn = ?, anio_publicacion = ?, categoria = ? WHERE libro_id = ?',
    [titulo, autor, isbn, anio_publicacion, categoria, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: 'Libro no encontrado' });
        return;
      }
      res.json({ message: 'Libro actualizado exitosamente' });
    }
  );
});

// Eliminar un libro
app.delete('/api/libros/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM LIBRO WHERE libro_id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Libro no encontrado' });
      return;
    }
    res.json({ message: 'Libro eliminado exitosamente' });
  });
});

// ==================== RUTAS PARA PRESTAMOS ====================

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

// Obtener un préstamo por ID
app.get('/api/prestamos/:id', (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT 
      p.prestamo_id,
      p.usuario_id,
      p.libro_id,
      p.fecha_prestamo,
      p.fecha_devolucion,
      u.userName as usuario_nombre,
      l.titulo as libro_titulo
    FROM PRESTAMO p
    LEFT JOIN USUARIO u ON p.usuario_id = u.usuario_id
    LEFT JOIN LIBRO l ON p.libro_id = l.libro_id
    WHERE p.prestamo_id = ?
  `;
  
  db.get(query, [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }
    res.json(row);
  });
});

// Crear un nuevo préstamo
app.post('/api/prestamos', (req, res) => {
  const { usuario_id, libro_id, fecha_prestamo, fecha_devolucion } = req.body;
  
  // Primero obtener el siguiente ID disponible (ignorando NULLs)
  db.get('SELECT COALESCE(MAX(CAST(prestamo_id AS INTEGER)), 0) + 1 as nextId FROM PRESTAMO WHERE prestamo_id IS NOT NULL', [], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const nextId = row ? row.nextId : 1;
    
    // Insertar con el ID calculado
    db.run(
      'INSERT INTO PRESTAMO (prestamo_id, usuario_id, libro_id, fecha_prestamo, fecha_devolucion) VALUES (?, ?, ?, ?, ?)',
      [nextId, usuario_id, libro_id, fecha_prestamo, fecha_devolucion],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ id: nextId, message: 'Préstamo creado exitosamente' });
      }
    );
  });
});

// Actualizar un préstamo
app.put('/api/prestamos/:id', (req, res) => {
  const { id } = req.params;
  const { usuario_id, libro_id, fecha_prestamo, fecha_devolucion } = req.body;
  
  db.run(
    'UPDATE PRESTAMO SET usuario_id = ?, libro_id = ?, fecha_prestamo = ?, fecha_devolucion = ? WHERE prestamo_id = ?',
    [usuario_id, libro_id, fecha_prestamo, fecha_devolucion, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: 'Préstamo no encontrado' });
        return;
      }
      res.json({ message: 'Préstamo actualizado exitosamente' });
    }
  );
});

// Eliminar un préstamo
app.delete('/api/prestamos/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM PRESTAMO WHERE prestamo_id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }
    res.json({ message: 'Préstamo eliminado exitosamente' });
  });
});

// Ruta principal - servir el index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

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

