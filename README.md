# Control de Lavandería

Proyecto en HTML, CSS y JavaScript puro (sin dependencias).

## Estructura
```
lavanderia/
├── index.html          Pantalla de login
├── dashboard.html      Panel principal (requiere sesión)
├── css/
│   ├── base.css        Variables y estilos compartidos
│   ├── login.css       Estilos del login
│   └── dashboard.css   Estilos del panel
├── js/
│   ├── config.js       Usuario, contraseña y rutas
│   ├── auth.js         Login, logout y protección de páginas
│   ├── storage.js      Guardado de lavadas y gastos (localStorage)
│   ├── resumen.js      Cálculos: lavadas, ingresos, gastos, ganancia
│   ├── login.js        Lógica del formulario de login
│   └── dashboard.js    Lógica del panel
└── assets/             Imágenes y logos
```

## Uso
Abre `index.html` en el navegador.
Usuario: `ASPC` — Contraseña: `1234`

## Datos
Las lavadas y los gastos se guardan en el navegador (localStorage). Si se borran los datos del navegador o se abre en otro equipo, no aparecerán.
La moneda y el formato se cambian en `js/config.js`.

## Nota de seguridad
Las credenciales están en `js/config.js`, visibles para cualquiera que abra el código.
Para datos reales de clientes, el login debe moverse a un servidor.
