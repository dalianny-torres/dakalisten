# Dakalisten — Plataforma de Social Listening y Contenido Reactivo

Proyecto Final de Trimestre — Cátedra: **Bases de la Programación e Innovación** (UNITEC).

## Descripción
Dakalisten es una aplicación web desarrollada bajo arquitectura de tres capas (Frontend, Lógica de Negocio y Persistencia JSON/LocalStorage) diseñada para equipos de mercadeo e imagen de marca en retail. Permite centralizar comentarios de campañas publicitarias, clasificarlos automáticamente por intención (Compra, Duda Técnica, Elogio, Queja), monitorear alertas críticas de reputación y generar guiones cortos listos para grabar.

## Estructura del Proyecto
- `index.html`: Maquetación semántica y estructura modular en 4 bloques funcionales.
- `style.css`: Estilos corporativos, diseño responsivo (escritorio y móvil) y etiquetas semánticas.
- `main.js`: Lógica de negocio en JavaScript ES6+, sanitización XSS, validaciones de entrada, persistencia en `localStorage` y exportación de reportes.
- `data.json`: Esquema de datos inicial con metadatos institucionales, comentarios de campaña y banco de guiones reactivos.

## Ejecución Local
1. Clonar o descargar el repositorio.
2. Abrir la carpeta en Visual Studio Code.
3. Ejecutar `index.html` mediante la extensión **Live Server** o abrir directamente en el navegador.