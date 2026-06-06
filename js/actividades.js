// Variables
let allActividades = [];
let modalAdmin = null;

// Función para convertir minutos a horas
function formatearDuracion(minutos) {
    if (!minutos) return '0 minutos';
    if (minutos >= 60) {
        const horas = minutos / 60;
        return horas + (horas === 1 ? ' hora' : ' horas');
    }
    return minutos + ' minutos';
}

// Cargar actividades
function cargarActividadesExplorar() {
    const actividadesQuery = actividadesRef.where("estado", "==", "Activo");
    
    actividadesQuery.onSnapshot(snapshot => {
        allActividades = [];
        snapshot.forEach(doc => {
            allActividades.push({ id: doc.id, ...doc.data() });
        });
        filtrarActividades();
    }, error => {
        document.getElementById("actividadesContainer").innerHTML = `
            <div class="col-12 text-center p-5">
                <div class="alert alert-danger">
                    Error al cargar actividades. Verifica Firebase.
                </div>
            </div>
        `;
    });
}

// Filtrar
function filtrarActividades() {
    const searchTerm = document.getElementById("searchInput")?.value.toLowerCase() || "";
    const filtradas = allActividades.filter(act => 
        act.nombre?.toLowerCase().includes(searchTerm) || 
        act.fecha?.includes(searchTerm) || 
        act.tipoEvento?.toLowerCase().includes(searchTerm)
    );
    renderActividades(filtradas);
}

// Renderizar tarjetas
function renderActividades(actividades) {
    const container = document.getElementById("actividadesContainer");
    if (!container) return;
    
    if (actividades.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center p-5">
                <i class="fas fa-calendar-times fa-3x mb-3" style="color: #B592A0;"></i>
                <h4>No hay eventos disponibles</h4>
                <button class="btn btn-admin mt-3" onclick="abrirModalAdmin()">
                    <i class="fas fa-plus me-2"></i>Crear evento
                </button>
            </div>`;
        return;
    }
    
    container.innerHTML = actividades.map(act => {
        const ocupados = act.ocupados || 0;
        const capacidad = act.capacidadMaxima;
        const porcentaje = capacidad > 0 ? (ocupados / capacidad) * 100 : 0;
        const disponible = ocupados < capacidad;
        
        return `
            <div class="col-md-6 col-lg-4 fade-in">
                <div class="card-event p-3">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <h5 class="event-title mb-0">${escapeHtml(act.nombre)}</h5>
                        <span class="event-type">${escapeHtml(act.tipoEvento || 'Evento')}</span>
                    </div>
                    <p class="text-muted small mb-2">
                        <i class="far fa-calendar-alt me-1"></i> ${act.fecha} - ${act.hora}
                        <br><i class="far fa-clock me-1"></i> ${formatearDuracion(act.duracion)}
                    </p>
                    <div class="mb-2">
                        <div class="progress-capacity">
                            <div class="progress-fill" style="width: ${porcentaje}%"></div>
                        </div>
                    </div>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="small">
                            <i class="fas fa-users me-1"></i> ${ocupados}/${capacidad}
                        </span>
                        <span class="badge-capacity rounded-pill">
                            ${disponible ? '✓ Disponible' : '✗ Completo'}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Cargar actividades en admin
async function cargarAdminActividades() {
    const container = document.getElementById("listaAdminActividades");
    if (!container) return;
    
    container.innerHTML = '<div class="text-center">Cargando...</div>';
    
    try {
        const snapshot = await actividadesRef.get();
        
        if (snapshot.empty) {
            container.innerHTML = '<p class="text-muted text-center">No hay actividades registradas</p>';
            return;
        }
        
        container.innerHTML = "";
        snapshot.forEach(doc => {
            const data = doc.data();
            container.innerHTML += `
                <div class="admin-item d-flex justify-content-between align-items-center p-2 mb-2 border rounded">
                    <div>
                        <strong>${escapeHtml(data.nombre)}</strong><br>
                        <small>${data.fecha} | ${data.ocupados || 0}/${data.capacidadMaxima}</small>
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
        container.innerHTML = '<div class="alert alert-danger">Error al cargar actividades</div>';
    }
}

// Abrir modal
window.abrirModalAdmin = function() {
    if (modalAdmin) {
        document.getElementById("actividadFormModal").reset();
        document.getElementById("actividadId").value = "";
        modalAdmin.show();
    } else {
        const modalElement = document.getElementById('adminModal');
        if (modalElement) {
            modalAdmin = new bootstrap.Modal(modalElement);
            modalAdmin.show();
        } else {
            alert("Error: No se encontró el modal de administración");
        }
    }
};

// Editar actividad
window.editarActividadAdmin = async (id) => {
    try {
        const doc = await actividadesRef.doc(id).get();
        if (!doc.exists) {
            alert("La actividad no existe");
            return;
        }
        
        const data = doc.data();
        
        document.getElementById("actividadId").value = id;
        document.getElementById("nombre").value = data.nombre || "";
        document.getElementById("fecha").value = data.fecha || "";
        document.getElementById("hora").value = data.hora || "";
        document.getElementById("duracion").value = data.duracion || 60;
        document.getElementById("tipoEvento").value = data.tipoEvento || "";
        document.getElementById("capacidadMaxima").value = data.capacidadMaxima || "";
        document.getElementById("ocupados").value = data.ocupados || 0;
        document.getElementById("estado").value = data.estado || "Activo";
        
        if (modalAdmin) modalAdmin.show();
        
    } catch (error) {
        alert("Error al cargar los datos de la actividad");
    }
};

// Eliminar actividad
window.eliminarActividadAdmin = async (id) => {
    if (!confirm("¿Eliminar esta actividad? Se perderán las reservaciones asociadas.")) return;
    
    try {
        const reservas = await reservacionesRef.where("actividadId", "==", id).get();
        const batch = firebase.firestore().batch();
        
        reservas.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        batch.delete(actividadesRef.doc(id));
        await batch.commit();
        
        cargarAdminActividades();
        cargarActividadesExplorar();
        if (typeof cargarSelectActividades === 'function') cargarSelectActividades();
        if (typeof cargarReservaciones === 'function') cargarReservaciones();
        
        alert("Actividad eliminada correctamente");
        
    } catch (error) {
        alert("Error al eliminar: " + error.message);
    }
};

// Guardar actividad
async function guardarActividad(e) {
    e.preventDefault();
    
    const id = document.getElementById("actividadId").value;
    const nombre = document.getElementById("nombre").value.trim();
    const fecha = document.getElementById("fecha").value;
    const hora = document.getElementById("hora").value;
    
    if (!nombre || !fecha || !hora) {
        alert("Completa los campos obligatorios");
        return;
    }
    
    const data = {
        nombre: nombre,
        fecha: fecha,
        hora: hora,
        duracion: parseInt(document.getElementById("duracion").value) || 60,
        tipoEvento: document.getElementById("tipoEvento").value || "General",
        capacidadMaxima: parseInt(document.getElementById("capacidadMaxima").value),
        estado: document.getElementById("estado").value
    };
    
    if (isNaN(data.capacidadMaxima) || data.capacidadMaxima <= 0) {
        alert("La capacidad debe ser mayor a 0");
        return;
    }
    
    try {
        if (id) {
            const oldDoc = await actividadesRef.doc(id).get();
            data.ocupados = oldDoc.data()?.ocupados || 0;
            await actividadesRef.doc(id).update(data);
            alert("Actividad actualizada");
        } else {
            data.ocupados = 0;
            await actividadesRef.add(data);
            alert("Actividad creada");
        }
        
        document.getElementById("actividadFormModal").reset();
        document.getElementById("actividadId").value = "";
        cargarAdminActividades();
        cargarActividadesExplorar();
        if (typeof cargarSelectActividades === 'function') cargarSelectActividades();
        if (modalAdmin) modalAdmin.hide();
        
    } catch (error) {
        alert("Error al guardar: " + error.message);
    }
}

// Inicializar
document.addEventListener("DOMContentLoaded", () => {
    const modalElement = document.getElementById('adminModal');
    if (modalElement) {
        modalAdmin = new bootstrap.Modal(modalElement);
    }
    
    // Botón administrar
    const btnAdmin = document.getElementById("btnGestionActividades");
    if (btnAdmin) {
        btnAdmin.addEventListener("click", () => {
            document.getElementById("actividadFormModal").reset();
            document.getElementById("actividadId").value = "";
            cargarAdminActividades();
            if (modalAdmin) modalAdmin.show();
        });
    }
    
    // Formulario
    const form = document.getElementById("actividadFormModal");
    if (form) {
        form.addEventListener("submit", guardarActividad);
    }
    
    // Cancelar
    document.getElementById("cancelarEdit")?.addEventListener("click", () => {
        document.getElementById("actividadFormModal").reset();
        document.getElementById("actividadId").value = "";
    });
    
    // Buscador
    document.getElementById("searchInput")?.addEventListener("input", filtrarActividades);
    
    cargarActividadesExplorar();
});