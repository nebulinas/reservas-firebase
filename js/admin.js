// ============================================
// admin.js - Funciones exclusivas del administrador
// ============================================

// ==================== RESERVACIONES ====================

// Cargar TODAS las reservaciones (admin)
async function cargarTodasReservaciones() {
    const container = document.getElementById("adminReservacionesContainer");
    if (!container) return;
    
    container.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-spinner" role="status"></div><p class="mt-2">Cargando reservaciones...</p></div>';
    
    try {
        console.log("🔍 Buscando reservaciones...");
        
        // Obtener TODAS las reservaciones
        const reservasSnapshot = await reservacionesRef.get();
        
        console.log("📊 Reservaciones encontradas:", reservasSnapshot.size);
        
        if (reservasSnapshot.empty) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info text-center rounded-4">
                        <i class="fas fa-info-circle fa-2x mb-2"></i>
                        <h5>No hay reservaciones registradas</h5>
                        <p>Las reservaciones que se realicen aparecerán aquí</p>
                    </div>
                </div>
            `;
            return;
        }
        
        let html = '';
        let contador = 0;
        
        for (const resDoc of reservasSnapshot.docs) {
            const reserva = resDoc.data();
            
            // Obtener datos del participante
            let participante = null;
            try {
                const participanteDoc = await participantesRef.doc(reserva.participanteId).get();
                if (participanteDoc.exists) {
                    participante = participanteDoc.data();
                }
            } catch (e) {
                console.error("Error al obtener participante:", e);
            }
            
            // Obtener datos de la actividad
            let actividad = null;
            try {
                const actividadDoc = await actividadesRef.doc(reserva.actividadId).get();
                if (actividadDoc.exists) {
                    actividad = actividadDoc.data();
                }
            } catch (e) {
                console.error("Error al obtener actividad:", e);
            }
            
            // Si falta participante o actividad, mostrar datos parciales
            if (!participante || !actividad) {
                html += `
                    <div class="col-md-6 col-lg-4 fade-in">
                        <div class="ticket-card p-3" style="border-left-color: #dc3545;">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h6 class="fw-bold mb-0">⚠️ Datos incompletos</h6>
                                <span class="badge" style="background: #9C7178;">${reserva.ubicacion || 'Sin ubicación'}</span>
                            </div>
                            <hr>
                            <p class="small mb-1"><strong>ID Reserva:</strong> ${resDoc.id}</p>
                            <p class="small mb-1"><strong>Participante ID:</strong> ${reserva.participanteId}</p>
                            <p class="small mb-1"><strong>Actividad ID:</strong> ${reserva.actividadId}</p>
                            <button class="btn btn-danger btn-sm w-100 rounded-pill mt-2" onclick="adminCancelarReserva('${resDoc.id}', '${reserva.actividadId}')">
                                <i class="fas fa-trash me-1"></i>Eliminar Reservación
                            </button>
                        </div>
                    </div>
                `;
                contador++;
                continue;
            }
            
            // Formatear duración
            const duracionTexto = formatearDuracion(actividad.duracion);
            
            html += `
                <div class="col-md-6 col-lg-4 fade-in">
                    <div class="ticket-card p-3">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="fw-bold mb-0">${escapeHtml(participante.nombreCompleto || 'Sin nombre')}</h6>
                            <span class="badge" style="background: #9C7178;">${reserva.ubicacion || 'Sin ubicación'}</span>
                        </div>
                        <hr>
                        <p class="small mb-1"><strong>🎫 Evento:</strong> ${escapeHtml(actividad.nombre || 'Desconocido')}</p>
                        <p class="small mb-1"><strong>📅 Fecha:</strong> ${actividad.fecha || 'N/A'} - ${actividad.hora || 'N/A'}</p>
                        <p class="small mb-1"><strong>⏱️ Duración:</strong> ${duracionTexto}</p>
                        <p class="small mb-1"><strong>👤 Participante:</strong> ${escapeHtml(participante.nombreCompleto || 'N/A')}</p>
                        <p class="small mb-1"><strong>📞 Teléfono:</strong> ${participante.telefono || 'N/A'}</p>
                        <p class="small mb-1"><strong>🆔 DPI:</strong> ${participante.dpi || 'N/A'}</p>
                        <p class="small mb-2"><strong>📍 Domicilio:</strong> ${participante.domicilio || 'N/A'}</p>
                        <button class="btn btn-danger btn-sm w-100 rounded-pill mt-2" onclick="adminCancelarReserva('${resDoc.id}', '${reserva.actividadId}')">
                            <i class="fas fa-trash me-1"></i>Cancelar Reservación
                        </button>
                    </div>
                </div>
            `;
            contador++;
        }
        
        if (contador === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-warning text-center rounded-4">
                        <i class="fas fa-exclamation-triangle fa-2x mb-2"></i>
                        <h5>No se pudieron cargar las reservaciones</h5>
                        <p>Verifica que las reservaciones tengan participantes y actividades válidos</p>
                    </div>
                </div>
            `;
        } else {
            container.innerHTML = html;
            // Actualizar contador en el título
            const titleElement = document.querySelector("#reservaciones h4");
            if (titleElement) {
                titleElement.innerHTML = `<i class="fas fa-users me-2"></i>Todas las Reservaciones del Sistema (${contador})`;
            }
        }
        
    } catch (error) {
        console.error("❌ Error al cargar reservaciones:", error);
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger text-center rounded-4">
                    <i class="fas fa-exclamation-circle fa-2x mb-2"></i>
                    <h5>Error al cargar reservaciones</h5>
                    <p>${error.message}</p>
                    <button class="btn btn-outline-danger mt-2" onclick="cargarTodasReservaciones()">
                        <i class="fas fa-sync-alt me-2"></i>Reintentar
                    </button>
                </div>
            </div>
        `;
    }
}

// Cancelar reservación (admin)
window.adminCancelarReserva = async (reservaId, actividadId) => {
    if (confirm("⚠️ ¿Cancelar esta reservación? Se liberará el espacio.")) {
        try {
            // Obtener la reservación antes de eliminarla
            const reservaDoc = await reservacionesRef.doc(reservaId).get();
            if (!reservaDoc.exists) {
                alert("La reservación ya no existe");
                return;
            }
            
            // Eliminar reservación
            await reservacionesRef.doc(reservaId).delete();
            
            // Actualizar contador de ocupados de la actividad
            const actividadRef = actividadesRef.doc(actividadId);
            const actividad = await actividadRef.get();
            if (actividad.exists) {
                const nuevosOcupados = Math.max(0, (actividad.data().ocupados || 0) - 1);
                await actividadRef.update({ ocupados: nuevosOcupados });
                console.log(`✅ Ocupados actualizados: ${nuevosOcupados}`);
            }
            
            alert("✅ Reservación cancelada correctamente");
            
            // Recargar todas las listas
            cargarTodasReservaciones();
            if (typeof cargarAdminActividades === 'function') {
                cargarAdminActividades();
            }
            if (typeof cargarActividadesExplorar === 'function') {
                cargarActividadesExplorar();
            }
            
        } catch (error) {
            console.error("Error al cancelar:", error);
            alert("Error al cancelar: " + error.message);
        }
    }
};

// ==================== USUARIOS ====================

// Cargar lista de usuarios (CORREGIDO)
async function cargarUsuarios() {
    const container = document.getElementById("listaUsuariosContainer");
    if (!container) return;
    
    container.innerHTML = '<div class="col-12 text-center"><div class="spinner-border"></div><p>Cargando usuarios...</p></div>';
    
    try {
        const usuariosSnapshot = await db.collection("usuarios").get();
        
        if (usuariosSnapshot.empty) {
            container.innerHTML = '<div class="col-12 alert alert-info">No hay usuarios registrados</div>';
            return;
        }
        
        let html = '';
        usuariosSnapshot.forEach(doc => {
            const user = doc.data();
            
            // Manejar diferentes formatos de fecha
            let fechaFormateada = 'N/A';
            if (user.fechaRegistro) {
                if (typeof user.fechaRegistro === 'string') {
                    fechaFormateada = user.fechaRegistro.split('T')[0];
                } else if (user.fechaRegistro?.toDate) {
                    fechaFormateada = user.fechaRegistro.toDate().toLocaleDateString();
                } else if (user.fechaRegistro instanceof Date) {
                    fechaFormateada = user.fechaRegistro.toLocaleDateString();
                }
            }
            
            html += `
                <div class="col-md-6 col-lg-4 mb-3 fade-in">
                    <div class="ticket-card p-3">
                        <div class="d-flex justify-content-between align-items-start">
                            <h6 class="fw-bold mb-0">${escapeHtml(user.nombre || user.email)}</h6>
                            <span class="badge ${user.rol === 'admin' ? 'bg-danger' : 'bg-secondary'}">
                                <i class="fas ${user.rol === 'admin' ? 'fa-crown' : 'fa-user'} me-1"></i>
                                ${user.rol === 'admin' ? 'Administrador' : 'Usuario'}
                            </span>
                        </div>
                        <hr>
                        <p class="small mb-1"><i class="fas fa-envelope me-1"></i> ${user.email}</p>
                        <p class="small mb-1"><i class="fas fa-calendar me-1"></i> Registrado: ${fechaFormateada}</p>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
        
    } catch (error) {
        console.error("Error al cargar usuarios:", error);
        container.innerHTML = `<div class="col-12 alert alert-danger">Error: ${error.message}</div>`;
    }
}

// ==================== ACTIVIDADES (ADMIN) ====================

// Cargar actividades en el panel de administración
async function cargarAdminActividades() {
    const container = document.getElementById("listaAdminActividades");
    if (!container) return;
    
    container.innerHTML = '<div class="text-center"><div class="spinner-border spinner-sm"></div> Cargando...</div>';
    
    try {
        const snapshot = await actividadesRef.get();
        
        if (snapshot.empty) {
            container.innerHTML = '<p class="text-muted text-center">No hay actividades registradas. ¡Crea una!</p>';
            return;
        }
        
        container.innerHTML = "";
        snapshot.forEach(doc => {
            const data = doc.data();
            const duracionTexto = formatearDuracion(data.duracion);
            
            container.innerHTML += `
                <div class="admin-item d-flex justify-content-between align-items-center p-2 mb-2 border rounded">
                    <div>
                        <strong>${escapeHtml(data.nombre)}</strong><br>
                        <small class="text-muted">${data.fecha} | ${duracionTexto} | ${data.ocupados || 0}/${data.capacidadMaxima} | ${data.estado}</small>
                    </div>
                    <div>
                        <button class="btn btn-sm btn-warning me-1" onclick="editarActividadAdmin('${doc.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="eliminarActividadAdmin('${doc.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
    } catch (error) {
        console.error("Error cargando admin:", error);
        container.innerHTML = '<div class="alert alert-danger">Error al cargar actividades</div>';
    }
}

// Formatear duración (minutos a horas)
function formatearDuracion(minutos) {
    if (!minutos) return '0 minutos';
    if (minutos >= 60) {
        const horas = minutos / 60;
        const horasEnteras = Math.floor(horas);
        const minutosRestantes = minutos % 60;
        if (minutosRestantes === 0) {
            return horasEnteras + (horasEnteras === 1 ? ' hora' : ' horas');
        }
        return horasEnteras + (horasEnteras === 1 ? ' hora' : ' horas') + ' y ' + minutosRestantes + ' min';
    }
    return minutos + ' minutos';
}

// ==================== INICIALIZACIÓN ====================

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    console.log("✅ Admin.js cargado correctamente");
    
    // Cargar reservaciones
    if (document.getElementById("adminReservacionesContainer")) {
        cargarTodasReservaciones();
    }
    
    // Cargar usuarios
    if (document.getElementById("listaUsuariosContainer")) {
        cargarUsuarios();
    }
    
    // Cargar actividades (si existe el contenedor)
    if (document.getElementById("listaAdminActividades")) {
        cargarAdminActividades();
    }
    
    // Botón actualizar reservaciones
    const refreshBtn = document.getElementById('refreshAdminReservas');
    if (refreshBtn) {
        // Eliminar event listeners anteriores para evitar duplicados
        const newBtn = refreshBtn.cloneNode(true);
        refreshBtn.parentNode.replaceChild(newBtn, refreshBtn);
        
        newBtn.addEventListener('click', () => {
            console.log("🔄 Actualizando reservaciones...");
            cargarTodasReservaciones();
        });
    }
});

// ==================== FUNCIONES AUXILIARES GLOBALES ====================

// Función para escapar HTML (seguridad)
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Función para editar actividad (será llamada desde el HTML)
window.editarActividadAdmin = async (id) => {
    try {
        const doc = await actividadesRef.doc(id).get();
        if (!doc.exists) {
            alert("La actividad no existe");
            return;
        }
        
        const data = doc.data();
        
        // Llenar el formulario del modal (asegúrate que existan en tu HTML)
        const actividadIdInput = document.getElementById("actividadId");
        const nombreInput = document.getElementById("nombre");
        const fechaInput = document.getElementById("fecha");
        const horaInput = document.getElementById("hora");
        const duracionInput = document.getElementById("duracion");
        const tipoEventoInput = document.getElementById("tipoEvento");
        const capacidadInput = document.getElementById("capacidadMaxima");
        const estadoSelect = document.getElementById("estado");
        
        if (actividadIdInput) actividadIdInput.value = id;
        if (nombreInput) nombreInput.value = data.nombre || "";
        if (fechaInput) fechaInput.value = data.fecha || "";
        if (horaInput) horaInput.value = data.hora || "";
        if (duracionInput) duracionInput.value = data.duracion || 60;
        if (tipoEventoInput) tipoEventoInput.value = data.tipoEvento || "";
        if (capacidadInput) capacidadInput.value = data.capacidadMaxima || "";
        if (estadoSelect) estadoSelect.value = data.estado || "Activo";
        
        // Abrir modal si existe la función
        if (typeof abrirModalAdmin === 'function') {
            abrirModalAdmin();
        } else {
            // Intentar abrir modal de Bootstrap manualmente
            const modalElement = document.getElementById('adminModal');
            if (modalElement) {
                const modal = new bootstrap.Modal(modalElement);
                modal.show();
            }
        }
        
    } catch (error) {
        console.error("Error al editar:", error);
        alert("Error al cargar los datos de la actividad");
    }
};

// Función para eliminar actividad
window.eliminarActividadAdmin = async (id) => {
    if (!confirm("⚠️ ¿Eliminar esta actividad? Se perderán TODAS las reservaciones asociadas.")) return;
    
    try {
        // Eliminar reservaciones relacionadas
        const reservas = await reservacionesRef.where("actividadId", "==", id).get();
        const batch = firebase.firestore().batch();
        
        reservas.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        // Eliminar actividad
        const actividadRef = actividadesRef.doc(id);
        batch.delete(actividadRef);
        
        await batch.commit();
        
        alert("✅ Actividad eliminada correctamente");
        
        // Recargar todas las vistas
        if (typeof cargarAdminActividades === 'function') cargarAdminActividades();
        if (typeof cargarActividadesExplorar === 'function') cargarActividadesExplorar();
        if (typeof cargarSelectActividades === 'function') cargarSelectActividades();
        if (typeof cargarTodasReservaciones === 'function') cargarTodasReservaciones();
        
    } catch (error) {
        console.error("Error al eliminar:", error);
        alert("Error al eliminar la actividad: " + error.message);
    }
};