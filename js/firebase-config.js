
// Configuración de Firebase - REEMPLAZA CON TUS DATOS
const firebaseConfig = {
    apiKey: "AIzaSyAUmzHjoYa8pU_T-P38lFqFSXMMHAdXnyE",
    authDomain: "sistemareservaciones-da8a9.firebaseapp.com",
    projectId: "sistemareservaciones-da8a9",
    storageBucket: "sistemareservaciones-da8a9.firebasestorage.app",
    messagingSenderId: "895659243827",
    appId: "1:895659243827:web:d265f95a4f483d85356646"
  };

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Referencias globales a las colecciones
const actividadesRef = db.collection("actividades");
const participantesRef = db.collection("participantes");
const reservacionesRef = db.collection("reservaciones");