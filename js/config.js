// Configuración global de la aplicación
const CONFIG = {
  USER: "ASPC",
  PASSWORD: "1234",
  SESSION_KEY: "lavanderia_sesion",
  LOGIN_PAGE: "index.html",
  HOME_PAGE: "dashboard.html",

  // Datos del negocio
  STORAGE_KEY: "lavanderia_datos",
  LOCALE: "es-CO",
  CURRENCY: "COP",

  // Catálogo fijo de prendas
  CATALOGO_LAVADAS: [
    { id: "camuflado", nombre: "Camuflado completo", precio: 7000 },
    { id: "buso-verde-extra", nombre: "Prenda extra", precio: 1000, requiereCamuflado: true },
    { id: "uniforme-deporte", nombre: "Uniforme de deporte", precio: 3000 },
    { id: "colcha-cobija-toalla", nombre: "Colcha, cobija o toalla", precio: 2000 }
  ],

  // Completa estos datos para generar referencias reales en los QR
  NEQUI_DESTINO: "",
  BREB_DESTINO: ""
};
