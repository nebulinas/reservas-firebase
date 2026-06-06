// Obtener instancias
const auth = firebase.auth();


// Variable global para el rol
let currentUserRole = null;

// ESCUCHA EL ESTADO DE AUTENTICACIÓN
firebase.auth().onAuthStateChanged(async (user) => {
    console.log("🔍 onAuthStateChanged - Usuario:", user?.email);
    
    if (user) {
        // Intentar obtener el rol del usuario desde Firestore
        try {
            const userDocRef = db.collection('usuarios').doc(user.uid);
            const userDoc = await userDocRef.get();
            
            if (userDoc.exists) {
                currentUserRole = userDoc.data().rol;
                console.log("✅ Rol encontrado:", currentUserRole);
            } else {
                // Determinar rol por email
                let rolAsignado = 'usuario';
                if (user.email === 'admin@eventi.com') {
                    rolAsignado = 'admin';
                    console.log("👑 Usuario admin detectado");
                }
                
                await userDocRef.set({
                    email: user.email,
                    rol: rolAsignado,
                    nombre: user.email?.split('@')[0] || 'Usuario',
                    fechaRegistro: new Date().toISOString()
                });
                currentUserRole = rolAsignado;
                console.log("✅ Documento creado con rol:", currentUserRole);
            }
            
            // REDIRECCIÓN
            const currentPage = window.location.pathname.split('/').pop();
            console.log("📍 Página actual:", currentPage);
            console.log("👤 Rol:", currentUserRole);
            
            if (currentPage === 'index.html' || currentPage === 'registro.html' || currentPage === '') {
                if (currentUserRole === 'admin') {
                    console.log("🚀 Redirigiendo a admin.html");
                    window.location.href = 'admin.html';
                } else {
                    console.log("🚀 Redirigiendo a dashboard.html");
                    window.location.href = 'dashboard.html';
                }
            }
            
        } catch (error) {
            console.error("❌ Error:", error);
        }
        
    } else {
        currentUserRole = null;
        const currentPage = window.location.pathname.split('/').pop();
        if (currentPage === 'dashboard.html' || currentPage === 'admin.html') {
            console.log("🔒 Redirigiendo a login");
            window.location.href = 'index.html';
        }
    }
});

// FUNCIÓN DE LOGIN MEJORADA
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const mensajeDiv = document.getElementById('mensajeLogin');
            
            if (!email || !password) {
                mensajeDiv.innerHTML = `<div class="alert alert-danger">Por favor completa todos los campos</div>`;
                return;
            }
            
            const btn = loginForm.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Iniciando...';
            btn.disabled = true;
            
            try {
                console.log("📧 Intentando login con:", email);
                const userCredential = await auth.signInWithEmailAndPassword(email, password);
                console.log("✅ Login exitoso:", userCredential.user.email);
                
                mensajeDiv.innerHTML = `
                    <div class="alert alert-success rounded-pill">
                        <i class="fas fa-check-circle me-2"></i>
                        ¡Bienvenido! Redirigiendo...
                    </div>
                `;
                
                // No redirigimos aquí, onAuthStateChanged lo hará
                
            } catch (error) {
                console.error("❌ Error de login:", error);
                let mensajeError = '';
                switch (error.code) {
                    case 'auth/invalid-email':
                        mensajeError = 'Correo electrónico inválido';
                        break;
                    case 'auth/user-disabled':
                        mensajeError = 'Esta cuenta ha sido deshabilitada';
                        break;
                    case 'auth/user-not-found':
                        mensajeError = 'No existe una cuenta con este correo';
                        break;
                    case 'auth/wrong-password':
                        mensajeError = 'Contraseña incorrecta';
                        break;
                    case 'auth/too-many-requests':
                        mensajeError = 'Demasiados intentos. Intenta más tarde';
                        break;
                    default:
                        mensajeError = 'Error: ' + error.message;
                }
                
                mensajeDiv.innerHTML = `
                    <div class="alert alert-danger rounded-pill">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        ${mensajeError}
                    </div>
                `;
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }
    
    // REGISTRO
    const registroForm = document.getElementById('registroForm');
    if (registroForm) {
        registroForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword')?.value;
            const mensajeDiv = document.getElementById('mensajeRegistro');
            
            if (password !== confirmPassword) {
                mensajeDiv.innerHTML = `<div class="alert alert-danger">Las contraseñas no coinciden</div>`;
                return;
            }
            
            if (password.length < 6) {
                mensajeDiv.innerHTML = `<div class="alert alert-danger">La contraseña debe tener al menos 6 caracteres</div>`;
                return;
            }
            
            const btn = registroForm.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Registrando...';
            btn.disabled = true;
            
            try {
                console.log("📝 Registrando:", email);
                const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                console.log("✅ Registro exitoso");
                
                mensajeDiv.innerHTML = `<div class="alert alert-success">¡Cuenta creada! Redirigiendo...</div>`;
                
            } catch (error) {
                console.error("❌ Error:", error);
                let mensajeError = '';
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        mensajeError = 'Este correo ya está registrado';
                        break;
                    case 'auth/weak-password':
                        mensajeError = 'La contraseña es muy débil';
                        break;
                    default:
                        mensajeError = 'Error: ' + error.message;
                }
                mensajeDiv.innerHTML = `<div class="alert alert-danger">${mensajeError}</div>`;
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }
    
    // Botones de navegación
    const btnIrRegistro = document.getElementById('btnIrRegistro');
    if (btnIrRegistro) {
        btnIrRegistro.onclick = () => window.location.href = 'registro.html';
    }
    
    const btnIrLogin = document.getElementById('btnIrLogin');
    if (btnIrLogin) {
        btnIrLogin.onclick = () => window.location.href = 'index.html';
    }
});

// Cerrar sesión
function cerrarSesion() {
    firebase.auth().signOut().then(() => {
        console.log("✅ Sesión cerrada");
        window.location.href = 'index.html';
    }).catch(error => console.error("❌ Error:", error));
}