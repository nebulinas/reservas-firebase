// Cargar actividades en el select
async function cargarSelectActividades() {
    const snapshot = await actividadesRef.where("estado", "==", "Activo").get();
    const select = document.getElementById("actividadSelect");
    if (!select) return;
    
    select.innerHTML = '<option value="">-- Selecciona un evento --</option>';
    
    snapshot.forEach(doc => {
        const data = doc.data();
        const ocupados = data.ocupados || 0;
        const capacidad = data.capacidadMaxima;
        
        if (ocupados < capacidad) {
            select.innerHTML += `<option value="${doc.id}">${data.nombre} | ${data.fecha} ${data.hora} (${ocupados}/${capacidad})</option>`;
        }
    });
}

// Generar ubicación
async function generarUbicacion(actividadId) {
    const reservasSnapshot = await reservacionesRef.where("actividadId", "==", actividadId).get();
    const cantidad = reservasSnapshot.size;
    
    const filas = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const asientosPorFila = 5;
    const filaIndex = Math.floor(cantidad / asientosPorFila);
    const asientoIndex = (cantidad % asientosPorFila) + 1;
    
    if (filaIndex >= filas.length) return "SIN_ESPACIO";
    return `${filas[filaIndex]}${asientoIndex}`;
}

// Mostrar mensaje
function mostrarMensaje(mensaje, tipo) {
    const container = document.getElementById("reservaMensaje");
    if (!container) return;
    const alertClass = tipo === "success" ? "alert-success" : "alert-danger";
    container.innerHTML = `<div class="alert ${alertClass} rounded-pill">${mensaje}</div>`;
    setTimeout(() => container.innerHTML = "", 5000);
}

// Procesar registro
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("registroForm");
    if (!form) return;
    
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const actividadId = document.getElementById("actividadSelect").value;
        if (!actividadId) {
            mostrarMensaje("Selecciona una actividad", "error");
            return;
        }
        
        // Verificar disponibilidad
        const actividadDoc = await actividadesRef.doc(actividadId).get();
        const actividad = actividadDoc.data();
        
        if (!actividad || actividad.ocupados >= actividad.capacidadMaxima) {
            mostrarMensaje("Evento completo", "error");
            return;
        }
        
        // Generar ubicación
        const ubicacion = await generarUbicacion(actividadId);
        if (ubicacion === "SIN_ESPACIO") {
            mostrarMensaje("No hay más espacios", "error");
            return;
        }
        
        // Crear participante
        const nuevoParticipante = {
            nombreCompleto: document.getElementById("nombreCompleto").value,
            dpi: document.getElementById("dpi").value,
            telefono: document.getElementById("telefono").value,
            domicilio: document.getElementById("domicilio").value || "",
            genero: document.getElementById("genero").value,
            fechaRegistro: new Date().toISOString()
        };
        
        try {
            const participanteRef = await participantesRef.add(nuevoParticipante);
            
            await reservacionesRef.add({
                participanteId: participanteRef.id,
                actividadId: actividadId,
                ubicacion: ubicacion,
                fechaRegistro: new Date().toISOString().split("T")[0],
                estado: "Activa"
            });
            
            await actividadesRef.doc(actividadId).update({
                ocupados: actividad.ocupados + 1
            });
            
            mostrarMensaje(`✅ ¡Reservación exitosa! Ubicación: ${ubicacion}`, "success");
            form.reset();
            cargarSelectActividades();
            if (typeof cargarActividadesExplorar === 'function') cargarActividadesExplorar();
            if (typeof cargarReservaciones === 'function') cargarReservaciones();
            
        } catch (error) {
            console.error(error);
            mostrarMensaje("Error al reservar", "error");
        }
    });
    
    cargarSelectActividades();
});