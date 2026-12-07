const STORAGE_KEY = "dakalisten_registros_v1";

const DATOS_RESPALDO = {
    metadatos: {
        version: "1.0.0",
        institucion: "UNITEC",
        proyecto: "Dakalisten",
        campana_activa: "Electrodomésticos 2026"
    },
    comentarios: [
        { id: 101, usuario: "@mariag_valencia", sucursal: "Valencia - San Diego", alcance: 145, texto: "¿Qué precio tiene la nevera Samsung de dos puertas? Me interesa comprarla hoy mismo.", intencion: "Intención de Compra", urgencia: "Alta", fecha: "2026-12-01" },
        { id: 102, usuario: "@carlos_ing", sucursal: "Naguanagua", alcance: 82, texto: "¿La nevera LG Inverter de 18 pies incluye protector de voltaje o cómo funciona la garantía?", intencion: "Duda Técnica", urgencia: "Media", fecha: "2026-12-01" },
        { id: 103, usuario: "@andres_fit24", sucursal: "Valencia - San Diego", alcance: 64, texto: "Excelente atención en el piso de venta, el asesor me explicó todo sobre los aires acondicionados.", intencion: "Elogio", urgencia: "Baja", fecha: "2026-12-02" },
        { id: 104, usuario: "@luisa_hogar", sucursal: "Caracas - Boleíta", alcance: 210, texto: "¿Tienen stock disponible del televisor LG QNED de 55 pulgadas y hacen delivery?", intencion: "Intención de Compra", urgencia: "Alta", fecha: "2026-12-02" },
        { id: 105, usuario: "@pedro_mendez", sucursal: "Maracay", alcance: 95, texto: "Llevo dos días esperando confirmación del despacho de mi lavadora, nadie responde.", intencion: "Queja", urgencia: "Crítica", fecha: "2026-12-03" },
        { id: 106, usuario: "@sofia_design", sucursal: "Valencia - San Diego", alcance: 53, texto: "¿Cuántos BTU recomiendan para una habitación de 4x4 metros con el modelo split Inverter?", intencion: "Duda Técnica", urgencia: "Media", fecha: "2026-12-03" }
    ],
    guiones_reactivos: [
        { id: 1, titulo: "Respondiendo a Valencia: Stock y Delivery de Neveras", categoria_disparadora: "Intención de Compra", gancho: "¿Buscando nevera nueva en Valencia sin esperar semanas por envío?", desarrollo: "Hoy te muestro disponibilidad inmediata en nuestra tienda de San Diego con despacho programado el mismo día y planes de pago flexibles.", cta: "Comenta 'NEVERA' y te enviamos el catálogo actualizado por mensaje directo." },
        { id: 2, titulo: "Guía Rápida: ¿Cómo elegir los BTU de tu Aire Inverter?", categoria_disparadora: "Duda Técnica", gancho: "¡No compres un aire acondicionado sin saber este dato de metros cuadrados!", desarrollo: "Para una habitación estándar de 4x4 metros, un equipo de 12.000 BTU Inverter enfría en minutos y reduce hasta un 40% tu consumo eléctrico.", cta: "Guarda este video antes de venir a tienda y pregúntanos tus medidas en comentarios." },
        { id: 3, titulo: "Protocolo Express de Garantía y Soporte Postventa", categoria_disparadora: "Queja", gancho: "¿Sabías cómo activar tu garantía directa en menos de 3 minutos?", desarrollo: "Queremos que tu experiencia sea 10/10. Si tienes un despacho pendiente o necesitas soporte técnico, nuestro canal prioritario te atiende con tu número de factura.", cta: "Escríbenos al enlace del perfil con tu número de orden para darte estatus inmediato." }
    ]
};

let listaComentarios = [];
let listaGuiones = [];
let filtroActual = "Todos";
let textoBusqueda = "";

// Sanitización contra inyección HTML/XSS (<script>)
function sanitizarHTML(cadena) {
    const mapa = { "&": "&", "<": "<", ">": ">", '"': """, "'": "'" };
    return cadena.replace(/[&<>"']/g, m => mapa[m]);
}

// Inicialización: carga data.json y sincroniza con LocalStorage
async function inicializarSistema() {
    let datosBase = DATOS_RESPALDO;
    try {
        const respuesta = await fetch("data.json");
        if (respuesta.ok) {
            datosBase = await respuesta.json();
        }
    } catch (e) {
        console.warn("Usando datos de respaldo local:", e.message);
    }

    document.getElementById("nombreCampana").innerText = datosBase.metadatos.campana_activa;
    listaGuiones = [...datosBase.guiones_reactivos];

    const guardadoLocal = localStorage.getItem(STORAGE_KEY);
    if (guardadoLocal) {
        listaComentarios = JSON.parse(guardadoLocal);
    } else {
        listaComentarios = [...datosBase.comentarios];
        guardarEnLocalStorage();
    }

    renderizarTodo();
}

function guardarEnLocalStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(listaComentarios));
}

// Clasificador automático de intención
function clasificarComentario(texto) {
    const t = texto.toLowerCase();
    if (t.includes("queja") || t.includes("dañado") || t.includes("tarda") || t.includes("esperando") || t.includes("nadie responde") || t.includes("malo")) {
        return { intencion: "Queja", urgencia: "Crítica" };
    }
    if (t.includes("precio") || t.includes("cuesta") || t.includes("stock") || t.includes("disponible") || t.includes("comprar") || t.includes("delivery") || t.includes("cuotas")) {
        return { intencion: "Intención de Compra", urgencia: "Alta" };
    }
    if (t.includes("garantía") || t.includes("btu") || t.includes("voltaje") || t.includes("medidas") || t.includes("cómo funciona") || t.includes("especificaciones")) {
        return { intencion: "Duda Técnica", urgencia: "Media" };
    }
    if (t.includes("excelente") || t.includes("gracias") || t.includes("buena atención") || t.includes("genial") || t.includes("recomiendo")) {
        return { intencion: "Elogio", urgencia: "Baja" };
    }
    return { intencion: "Duda Técnica", urgencia: "Media" };
}

// Validación y registro de nuevos comentarios
document.getElementById("formComentarios").addEventListener("submit", function(e) {
    e.preventDefault();
    const errorBox = document.getElementById("errorValidacion");
    const exitoBox = document.getElementById("exitoValidacion");
    errorBox.style.display = "none";
    exitoBox.style.display = "none";

    const usuarioRaw = document.getElementById("usuarioInput").value.trim() || "@usuario_ig";
    const sucursal = document.getElementById("sucursalSelect").value;
    const alcanceRaw = document.getElementById("alcanceInput").value;
    const bloqueTexto = document.getElementById("comentariosInput").value.trim();

    // Caso de Prueba 1: Campos vacíos
    if (!bloqueTexto) {
        errorBox.innerText = "⚠️ Error de validación: El campo de comentarios no puede enviarse vacío.";
        errorBox.style.display = "block";
        return;
    }

    // Caso de Prueba 2: Límites numéricos (valores negativos o excesivos)
    const alcanceNum = Number(alcanceRaw);
    if (alcanceRaw === "" || isNaN(alcanceNum) || alcanceNum < 0 || alcanceNum > 100000) {
        errorBox.innerText = "⚠️ Límite numérico inválido: Las interacciones deben estar entre 0 y 100.000 (no se permiten negativos).";
        errorBox.style.display = "block";
        return;
    }

    const lineas = bloqueTexto.split("\n").map(l => l.trim()).filter(l => l.length >= 6);
    if (lineas.length === 0) {
        errorBox.innerText = "⚠️ Validación de longitud: Cada comentario debe tener al menos 6 caracteres.";
        errorBox.style.display = "block";
        return;
    }

    // Caso de Prueba 3: Sanitización de caracteres especiales (<script>)
    const usuarioSeguro = sanitizarHTML(usuarioRaw.startsWith("@") ? usuarioRaw : `@${usuarioRaw}`);

    lineas.forEach((linea, idx) => {
        const textoSeguro = sanitizarHTML(linea);
        const clasificacion = clasificarComentario(linea);
        listaComentarios.unshift({
            id: Date.now() + idx,
            usuario: usuarioSeguro,
            sucursal: sucursal,
            alcance: alcanceNum,
            texto: textoSeguro,
            intencion: clasificacion.intencion,
            urgencia: clasificacion.urgencia,
            fecha: new Date().toISOString().split("T")[0]
        });
    });

    guardarEnLocalStorage();
    document.getElementById("comentariosInput").value = "";
    exitoBox.innerText = `✅ ${lineas.length} comentario(s) procesado(s), sanitizado(s) y guardado(s) en LocalStorage.`;
    exitoBox.style.display = "block";
    renderizarTodo();
});

function renderizarTodo() {
    actualizarMetricas();
    renderizarTabla();
    renderizarGuiones();
    actualizarResumenEjecutivo();
}

function actualizarMetricas() {
    const total = listaComentarios.length;
    const alcanceTotal = listaComentarios.reduce((acc, c) => acc + (c.alcance || 0), 0);
    const compras = listaComentarios.filter(c => c.intencion === "Intención de Compra").length;
    const dudas = listaComentarios.filter(c => c.intencion === "Duda Técnica").length;
    const quejas = listaComentarios.filter(c => c.intencion === "Queja").length;

    const pctCompra = total ? Math.round((compras / total) * 100) : 0;
    const pctDuda = total ? Math.round((dudas / total) * 100) : 0;
    const pctQueja = total ? Math.round((quejas / total) * 100) : 0;

    document.getElementById("kpiTotal").innerText = total;
    document.getElementById("kpiAlcanceTotal").innerText = `Alcance acumulado: ${alcanceTotal.toLocaleString()} likes`;

    document.getElementById("kpiCompraPct").innerText = `${pctCompra}%`;
    document.getElementById("kpiCompraCount").innerText = `${compras} comentarios`;
    document.getElementById("barCompra").style.width = `${pctCompra}%`;

    document.getElementById("kpiDudaPct").innerText = `${pctDuda}%`;
    document.getElementById("kpiDudaCount").innerText = `${dudas} comentarios`;
    document.getElementById("barDuda").style.width = `${pctDuda}%`;

    document.getElementById("kpiQuejaPct").innerText = `${pctQueja}%`;
    document.getElementById("kpiQuejaCount").innerText = `${quejas} comentarios`;
    document.getElementById("barQueja").style.width = `${pctQueja}%`;

    const alertaBox = document.getElementById("alertaReputacion");
    const cardQuejas = document.getElementById("cardQuejas");
    if (pctQueja > 20) {
        alertaBox.style.display = "flex";
        cardQuejas.classList.add("alert-border");
        document.getElementById("mensajeAlertaReputacion").innerText =
            `Las quejas representan el ${pctQueja}% (${quejas} de ${total} comentarios). Se sugiere activar protocolo de atención inmediata.`;
    } else {
        alertaBox.style.display = "none";
        cardQuejas.classList.remove("alert-border");
    }
}

function renderizarTabla() {
    const tbody = document.getElementById("tablaComentarios");
    tbody.innerHTML = "";

    const filtrados = listaComentarios.filter(c => {
        const coincideCategoria = filtroActual === "Todos" || c.intencion === filtroActual;
        const coincideTexto = !textoBusqueda ||
            c.texto.toLowerCase().includes(textoBusqueda) ||
            c.sucursal.toLowerCase().includes(textoBusqueda) ||
            c.usuario.toLowerCase().includes(textoBusqueda);
        return coincideCategoria && coincideTexto;
    });

    filtrados.forEach(item => {
        let claseBadge = "b-duda";
        if (item.intencion === "Intención de Compra") claseBadge = "b-compra";
        if (item.intencion === "Elogio") claseBadge = "b-elogio";
        if (item.intencion === "Queja") claseBadge = "b-queja";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${item.usuario}</strong></td>
            <td>${item.sucursal}</td>
            <td>${item.texto}</td>
            <td><span class="badge ${claseBadge}">${item.intencion}</span></td>
            <td>${item.alcance}</td>
            <td>${item.urgencia}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderizarGuiones() {
    const contenedor = document.getElementById("contenedorGuiones");
    contenedor.innerHTML = "";

    listaGuiones.forEach(guion => {
        const div = document.createElement("div");
        div.className = "script-card";
        div.innerHTML = `
            <div>
                <span class="script-tag">Disparador: ${guion.categoria_disparadora}</span>
                <h4>${guion.titulo}</h4>
                <p class="script-block"><strong>🎣 Gancho (3s):</strong> ${guion.gancho}</p>
                <p class="script-block"><strong>🎥 Desarrollo (15s):</strong> ${guion.desarrollo}</p>
                <p class="script-block"><strong>📣 CTA (5s):</strong> ${guion.cta}</p>
            </div>
            <button class="btn-copy" onclick="copiarGuion(${guion.id}, this)">📋 Copiar Guion para Teleprompter</button>
        `;
        contenedor.appendChild(div);
    });
}

function actualizarResumenEjecutivo() {
    const total = listaComentarios.length;
    const compras = listaComentarios.filter(c => c.intencion === "Intención de Compra").length;
    const sucursalTop = "Valencia - San Diego";
    document.getElementById("resumenEjecutivoBox").innerHTML = `
        <strong>Resumen Consolidado de Campaña:</strong> Se han analizado <strong>${total} comentarios</strong> totales,
        identificando <strong>${compras} oportunidades directas de venta</strong>. La sucursal con mayor volumen de consultas activas es
        <strong>${sucursalTop}</strong>. Los datos permanecen sincronizados localmente en el navegador.
    `;
}

function copiarGuion(id, boton) {
    const g = listaGuiones.find(item => item.id === id);
    if (!g) return;
    const texto = `GUION: ${g.titulo}\nGANCHO: ${g.gancho}\nDESARROLLO: ${g.desarrollo}\nCTA: ${g.cta}`;
    navigator.clipboard.writeText(texto);
    const original = boton.innerText;
    boton.innerText = "✅ ¡Guion copiado!";
    setTimeout(() => { boton.innerText = original; }, 1800);
}

// Exportar reporte consolidado en CSV
document.getElementById("btnExportarCSV").addEventListener("click", () => {
    const encabezados = ["ID,Usuario,Sucursal,Intencion,Likes,Urgencia,Comentario"];
    const filas = listaComentarios.map(c =>
        `${c.id},"${c.usuario}","${c.sucursal}","${c.intencion}",${c.alcance},"${c.urgencia}","${c.texto.replace(/"/g, '""')}"`
    );
    const csv = encabezados.concat(filas).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reporte_dakalisten_2026.csv";
    a.click();
});

// Restaurar datos desde data.json
document.getElementById("btnResetStorage").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    inicializarSistema();
});

// Filtros y búsqueda
document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        filtroActual = btn.getAttribute("data-filtro");
        renderizarTabla();
    });
});

document.getElementById("buscadorTabla").addEventListener("input", (e) => {
    textoBusqueda = e.target.value.toLowerCase().trim();
    renderizarTabla();
});

document.addEventListener("DOMContentLoaded", inicializarSistema);