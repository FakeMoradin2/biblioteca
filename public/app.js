const API_BASE = 'http://localhost:3000/api';

// ==================== GESTIÓN DE TABS ====================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        
        // Actualizar botones
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Actualizar contenido
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
        
        // Cargar datos según la pestaña
        if (tabName === 'usuarios') cargarUsuarios();
        if (tabName === 'libros') cargarLibros();
        if (tabName === 'prestamos') cargarPrestamos();
    });
});

// ==================== USUARIOS ====================
async function cargarUsuarios() {
    try {
        const response = await fetch(`${API_BASE}/usuarios`);
        const usuarios = await response.json();
        
        const container = document.getElementById('usuarios-list');
        
        if (usuarios.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No hay usuarios registrados</h3><p>Haz clic en "Nuevo Usuario" para agregar uno</p></div>';
            return;
        }
        
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Teléfono</th>
                        <th>Fecha Registro</th>
                        <th>Estatus</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        usuarios.forEach(usuario => {
            html += `
                <tr>
                    <td>${usuario.usuario_id}</td>
                    <td>${usuario.userName}</td>
                    <td>${usuario.correo}</td>
                    <td>${usuario.telefono}</td>
                    <td>${usuario.fecha_registro}</td>
                    <td>${usuario.estatus ? '✅ Activo' : '❌ Inactivo'}</td>
                    <td>
                        <button class="btn btn-edit" onclick="editarUsuario(${usuario.usuario_id})">Editar</button>
                        <button class="btn btn-delete" onclick="eliminarUsuario(${usuario.usuario_id})">Eliminar</button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error al cargar usuarios:', error);
        document.getElementById('usuarios-list').innerHTML = '<div class="empty-state"><h3>Error al cargar usuarios</h3></div>';
    }
}

function abrirModalUsuario(id = null) {
    const modal = document.getElementById('modal-usuario');
    const form = document.getElementById('form-usuario');
    const title = document.getElementById('modal-usuario-title');
    
    form.reset();
    document.getElementById('usuario-id').value = '';
    document.getElementById('usuario-fecha').value = new Date().toISOString().split('T')[0];
    
    if (id) {
        title.textContent = 'Editar Usuario';
        cargarUsuario(id);
    } else {
        title.textContent = 'Nuevo Usuario';
    }
    
    modal.style.display = 'block';
}

async function cargarUsuario(id) {
    try {
        const response = await fetch(`${API_BASE}/usuarios/${id}`);
        const usuario = await response.json();
        
        document.getElementById('usuario-id').value = usuario.usuario_id;
        document.getElementById('usuario-name').value = usuario.userName;
        document.getElementById('usuario-correo').value = usuario.correo;
        document.getElementById('usuario-telefono').value = usuario.telefono;
        document.getElementById('usuario-fecha').value = usuario.fecha_registro;
        document.getElementById('usuario-estatus').value = usuario.estatus;
    } catch (error) {
        console.error('Error al cargar usuario:', error);
        alert('Error al cargar el usuario');
    }
}

function cerrarModalUsuario() {
    document.getElementById('modal-usuario').style.display = 'none';
}

document.getElementById('form-usuario').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('usuario-id').value;
    const data = {
        userName: document.getElementById('usuario-name').value,
        correo: document.getElementById('usuario-correo').value,
        telefono: document.getElementById('usuario-telefono').value,
        fecha_registro: document.getElementById('usuario-fecha').value,
        estatus: parseInt(document.getElementById('usuario-estatus').value)
    };
    
    try {
        const url = id ? `${API_BASE}/usuarios/${id}` : `${API_BASE}/usuarios`;
        const method = id ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            cerrarModalUsuario();
            cargarUsuarios();
            alert(id ? 'Usuario actualizado exitosamente' : 'Usuario creado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar el usuario');
    }
});

async function editarUsuario(id) {
    abrirModalUsuario(id);
}

async function eliminarUsuario(id) {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/usuarios/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            cargarUsuarios();
            alert('Usuario eliminado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar el usuario');
    }
}

// ==================== LIBROS ====================
async function cargarLibros() {
    try {
        const response = await fetch(`${API_BASE}/libros`);
        const libros = await response.json();
        
        const container = document.getElementById('libros-list');
        
        if (libros.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No hay libros registrados</h3><p>Haz clic en "Nuevo Libro" para agregar uno</p></div>';
            return;
        }
        
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Título</th>
                        <th>Autor</th>
                        <th>ISBN</th>
                        <th>Año</th>
                        <th>Categoría</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        libros.forEach(libro => {
            html += `
                <tr>
                    <td>${libro.libro_id}</td>
                    <td>${libro.titulo}</td>
                    <td>${libro.autor}</td>
                    <td>${libro.isbn}</td>
                    <td>${libro.anio_publicacion}</td>
                    <td>${libro.categoria}</td>
                    <td>
                        <button class="btn btn-edit" onclick="editarLibro(${libro.libro_id})">Editar</button>
                        <button class="btn btn-delete" onclick="eliminarLibro(${libro.libro_id})">Eliminar</button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error al cargar libros:', error);
        document.getElementById('libros-list').innerHTML = '<div class="empty-state"><h3>Error al cargar libros</h3></div>';
    }
}

function abrirModalLibro(id = null) {
    const modal = document.getElementById('modal-libro');
    const form = document.getElementById('form-libro');
    const title = document.getElementById('modal-libro-title');
    
    form.reset();
    document.getElementById('libro-id').value = '';
    
    if (id) {
        title.textContent = 'Editar Libro';
        cargarLibro(id);
    } else {
        title.textContent = 'Nuevo Libro';
    }
    
    modal.style.display = 'block';
}

async function cargarLibro(id) {
    try {
        const response = await fetch(`${API_BASE}/libros/${id}`);
        const libro = await response.json();
        
        document.getElementById('libro-id').value = libro.libro_id;
        document.getElementById('libro-titulo').value = libro.titulo;
        document.getElementById('libro-autor').value = libro.autor;
        document.getElementById('libro-isbn').value = libro.isbn;
        document.getElementById('libro-anio').value = libro.anio_publicacion;
        document.getElementById('libro-categoria').value = libro.categoria;
    } catch (error) {
        console.error('Error al cargar libro:', error);
        alert('Error al cargar el libro');
    }
}

function cerrarModalLibro() {
    document.getElementById('modal-libro').style.display = 'none';
}

document.getElementById('form-libro').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('libro-id').value;
    const data = {
        titulo: document.getElementById('libro-titulo').value,
        autor: document.getElementById('libro-autor').value,
        isbn: document.getElementById('libro-isbn').value,
        anio_publicacion: parseInt(document.getElementById('libro-anio').value),
        categoria: document.getElementById('libro-categoria').value
    };
    
    try {
        const url = id ? `${API_BASE}/libros/${id}` : `${API_BASE}/libros`;
        const method = id ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            cerrarModalLibro();
            cargarLibros();
            alert(id ? 'Libro actualizado exitosamente' : 'Libro creado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar el libro');
    }
});

async function editarLibro(id) {
    abrirModalLibro(id);
}

async function eliminarLibro(id) {
    if (!confirm('¿Estás seguro de eliminar este libro?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/libros/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            cargarLibros();
            alert('Libro eliminado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar el libro');
    }
}

// ==================== PRESTAMOS ====================
async function cargarPrestamos() {
    try {
        const response = await fetch(`${API_BASE}/prestamos`);
        const prestamos = await response.json();
        
        const container = document.getElementById('prestamos-list');
        
        if (prestamos.length === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No hay préstamos registrados</h3><p>Haz clic en "Nuevo Préstamo" para agregar uno</p></div>';
            return;
        }
        
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Usuario</th>
                        <th>Libro</th>
                        <th>Fecha Préstamo</th>
                        <th>Fecha Devolución</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        prestamos.forEach(prestamo => {
            html += `
                <tr>
                    <td>${prestamo.prestamo_id}</td>
                    <td>${prestamo.usuario_nombre || `ID: ${prestamo.usuario_id}`}</td>
                    <td>${prestamo.libro_titulo || `ID: ${prestamo.libro_id}`}</td>
                    <td>${prestamo.fecha_prestamo}</td>
                    <td>${prestamo.fecha_devolucion || 'Pendiente'}</td>
                    <td>
                        <button class="btn btn-edit" onclick="editarPrestamo(${prestamo.prestamo_id})">Editar</button>
                        <button class="btn btn-delete" onclick="eliminarPrestamo(${prestamo.prestamo_id})">Eliminar</button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error al cargar préstamos:', error);
        document.getElementById('prestamos-list').innerHTML = '<div class="empty-state"><h3>Error al cargar préstamos</h3></div>';
    }
}

async function cargarSelectsPrestamo() {
    try {
        // Cargar usuarios
        const usuariosRes = await fetch(`${API_BASE}/usuarios`);
        const usuarios = await usuariosRes.json();
        const selectUsuario = document.getElementById('prestamo-usuario');
        selectUsuario.innerHTML = '<option value="">Seleccione un usuario</option>';
        usuarios.forEach(u => {
            selectUsuario.innerHTML += `<option value="${u.usuario_id}">${u.userName} (${u.correo})</option>`;
        });
        
        // Cargar libros
        const librosRes = await fetch(`${API_BASE}/libros`);
        const libros = await librosRes.json();
        const selectLibro = document.getElementById('prestamo-libro');
        selectLibro.innerHTML = '<option value="">Seleccione un libro</option>';
        libros.forEach(l => {
            selectLibro.innerHTML += `<option value="${l.libro_id}">${l.titulo} - ${l.autor}</option>`;
        });
    } catch (error) {
        console.error('Error al cargar selects:', error);
    }
}

function abrirModalPrestamo(id = null) {
    const modal = document.getElementById('modal-prestamo');
    const form = document.getElementById('form-prestamo');
    const title = document.getElementById('modal-prestamo-title');
    
    form.reset();
    document.getElementById('prestamo-id').value = '';
    document.getElementById('prestamo-fecha-prestamo').value = new Date().toISOString().split('T')[0];
    
    cargarSelectsPrestamo();
    
    if (id) {
        title.textContent = 'Editar Préstamo';
        cargarPrestamo(id);
    } else {
        title.textContent = 'Nuevo Préstamo';
    }
    
    modal.style.display = 'block';
}

async function cargarPrestamo(id) {
    try {
        const response = await fetch(`${API_BASE}/prestamos/${id}`);
        const prestamo = await response.json();
        
        document.getElementById('prestamo-id').value = prestamo.prestamo_id;
        document.getElementById('prestamo-usuario').value = prestamo.usuario_id;
        document.getElementById('prestamo-libro').value = prestamo.libro_id;
        document.getElementById('prestamo-fecha-prestamo').value = prestamo.fecha_prestamo;
        document.getElementById('prestamo-fecha-devolucion').value = prestamo.fecha_devolucion || '';
    } catch (error) {
        console.error('Error al cargar préstamo:', error);
        alert('Error al cargar el préstamo');
    }
}

function cerrarModalPrestamo() {
    document.getElementById('modal-prestamo').style.display = 'none';
}

document.getElementById('form-prestamo').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('prestamo-id').value;
    const data = {
        usuario_id: parseInt(document.getElementById('prestamo-usuario').value),
        libro_id: parseInt(document.getElementById('prestamo-libro').value),
        fecha_prestamo: document.getElementById('prestamo-fecha-prestamo').value,
        fecha_devolucion: document.getElementById('prestamo-fecha-devolucion').value || null
    };
    
    try {
        const url = id ? `${API_BASE}/prestamos/${id}` : `${API_BASE}/prestamos`;
        const method = id ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            cerrarModalPrestamo();
            cargarPrestamos();
            alert(id ? 'Préstamo actualizado exitosamente' : 'Préstamo creado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar el préstamo');
    }
});

async function editarPrestamo(id) {
    abrirModalPrestamo(id);
}

async function eliminarPrestamo(id) {
    if (!confirm('¿Estás seguro de eliminar este préstamo?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/prestamos/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            cargarPrestamos();
            alert('Préstamo eliminado exitosamente');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar el préstamo');
    }
}

// Cerrar modales al hacer clic fuera
window.onclick = function(event) {
    const modals = ['modal-usuario', 'modal-libro', 'modal-prestamo'];
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Cargar datos iniciales
cargarUsuarios();

