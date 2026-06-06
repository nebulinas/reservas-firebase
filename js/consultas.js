// Cargar reservaciones
async function cargarReservaciones() {
    const container = document.getElementById("listaReservacionesContainer");
    if (!container) return;
    
    container.innerHTML = `
        <div class="col-12 text-center py-5">
            <div class="spinner-border text-spinner" role="status"></div>
            <p>Cargando...</p>
        </div>
    `;
    
    try {
        const reservasSnapshot = await reservacionesRef.where("estado", "==", "Activa").get();
        
        if (reservasSnapshot.empty) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-ticket-alt fa-3x mb-3" style="color: #B592A0;"></i>
                    <h5>No hay reservaciones activas</h5>
                    <p>Regístrate en un evento para verlo aquí</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        for (const resDoc of reservasSnapshot.docs) {
            const reserva = resDoc.data();
            const participante = await participantesRef.doc(reserva.participanteId).get();
            const actividad = await actividadesRef.doc(reserva.actividadId).get();
            
            if (participante.exists && actividad.exists) {
                const p = participante.data();
                const a = actividad.data();
                
                html += `
                    <div class="col-md-6 col-lg-4 fade-in">
                        <div class="ticket-card p-3">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h6 class="fw-bold mb-0">${p.nombreCompleto}</h6>
                                <span class="badge" style="background: #9C7178;">${reserva.ubicacion}</span>
                            </div>
                            <hr class="my-2">
                            <p class="small mb-1"><strong>${a.nombre}</strong></p>
                            <p class="small mb-1">📅 ${a.fecha} - ${a.hora}</p>
                            <p class="small mb-1">📞 ${p.telefono}</p>
                            <p class="small mb-2">🆔 ${p.dpi}</p>
                            <button class="btn btn-danger btn-sm w-100 rounded-pill" onclick="cancelarReserva('${resDoc.id}', '${reserva.actividadId}')">
                                Cancelar
                            </button>
                        </div>
                    </div>
                `;
            }
        }
        
        container.innerHTML = html;
        
    } catch (error) {
        console.error(error);
        container.innerHTML = `<div class="col-12 alert alert-danger">Error: ${error.message}</div>`;
    }
}

// Cancelar reserva
window.cancelarReserva = async (reservaId, actividadId) => {
    if (confirm("¿Cancelar esta reservación?")) {
        try {
            const reservaDoc = await reservacionesRef.doc(reservaId).get();
            if (!reservaDoc.exists) return;
            
            await reservacionesRef.doc(reservaId).delete();
            
            const actividadRef = actividadesRef.doc(actividadId);
            const actividad = await actividadRef.get();
            if (actividad.exists) {
                const nuevosOcupados = Math.max(0, (actividad.data().ocupados || 0) - 1);
                await actividadRef.update({ ocupados: nuevosOcupados });
            }
            
            alert("Reservación cancelada");
            cargarReservaciones();
            if (typeof cargarActividadesExplorar === 'function') cargarActividadesExplorar();
            if (typeof cargarSelectActividades === 'function') cargarSelectActividades();
            
        } catch (error) {
            alert("Error al cancelar: " + error.message);
        }
    }
};

// Inicializar
document.addEventListener("DOMContentLoaded", () => {
    cargarReservaciones();
    document.getElementById("refreshQueries")?.addEventListener("click", cargarReservaciones);
});