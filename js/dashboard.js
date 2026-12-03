// Lógica del panel principal
Auth.requireLogin();

const $ = id => document.getElementById(id);
let periodo = "mes";
let filtroHistorial = "todo";

function actualizar() {
  const r = Resumen.calcular(periodo);
  $("totalLavadas").textContent = r.cantidad;
  $("totalIngresos").textContent = Resumen.dinero(r.ingresos);
  $("totalGastos").textContent = Resumen.dinero(r.gastado);
  $("totalGanancia").textContent = Resumen.dinero(r.ganancia);
  $("cardGanancia").classList.toggle("negativa", r.ganancia < 0);
  pintarHistorialLavadas();
}

function leerMonto(valor) {
  const n = Number(String(valor).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function abrirDialogo(dialogId, formId) {
  const dialog = $(dialogId);
  $(formId === "formLavada" ? "lavadaError" : "gastoError").textContent = "";
  dialog.showModal();
}

function cerrarDialogo(dialogId) {
  $(dialogId).close();
}

function conectarFormulario(formId, dialogId, tipo, campos, errorId) {
  const form = $(formId);

  form.addEventListener("submit", e => {
    e.preventDefault();

    const monto = leerMonto(form.monto.value);
    if (monto <= 0) {
      $(errorId).textContent = "Ingresa un valor válido mayor que cero.";
      form.monto.focus();
      return;
    }

    const ahora = new Date();
    const registro = {
      fecha: Resumen.hoy(),
      registradoEn: ahora.toISOString(),
      monto
    };
    campos.forEach(c => { registro[c] = form[c].value.trim(); });
    Storage.add(tipo, registro);
    form.reset();
    cerrarDialogo(dialogId);
    actualizar();
  });
}

$("userName").textContent = Auth.currentUser();
$("logoutBtn").addEventListener("click", () => Auth.logout());

$("periodo").value = periodo;
$("periodo").addEventListener("change", e => { periodo = e.target.value; actualizar(); });

$("abrirLavada").addEventListener("click", abrirLavadas);
$("abrirGasto").addEventListener("click", () => abrirDialogo("dialogGasto", "formGasto"));

document.querySelectorAll("[data-cerrar]").forEach(boton => {
  boton.addEventListener("click", () => cerrarDialogo(boton.dataset.cerrar));
});

document.querySelectorAll(".registro-dialog").forEach(dialog => {
  dialog.addEventListener("click", e => {
    if (e.target === dialog) cerrarDialogo(dialog.id);
  });
});

conectarFormulario("formGasto", "dialogGasto", "gastos", ["concepto"], "gastoError");

let clienteLavadaSeleccionado = "";
let lavadaTemporal = {};
let facturaActivaId = null;
let metodoPagoSeleccionado = null;

function nombresLavadas() {
  const lavadas = Storage.list("lavadas") || [];
  const nombres = lavadas
    .map(registro => String(registro.cliente || "").trim())
    .filter(nombre => nombre);

  return [...new Map(nombres.map(nombre => [nombre.toLocaleLowerCase("es"), nombre])).values()]
    .sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function mostrarClientesLavada() {
  const busqueda = $("buscarCliente").value.trim();
  const nombres = nombresLavadas();
  const coincidencias = nombres.filter(nombre =>
    nombre.toLocaleLowerCase("es").includes(busqueda.toLocaleLowerCase("es"))
  );
  const resultados = $("clientesResultados");
  resultados.innerHTML = "";

  coincidencias.forEach(nombre => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "cliente-opcion";
    boton.textContent = nombre;
    boton.addEventListener("click", () => seleccionarClienteLavada(nombre));
    resultados.appendChild(boton);
  });

  if (busqueda && !nombres.some(nombre => nombre.toLocaleLowerCase("es") === busqueda.toLocaleLowerCase("es"))) {
    const nuevo = document.createElement("button");
    nuevo.type = "button";
    nuevo.className = "cliente-opcion cliente-nuevo";
    nuevo.innerHTML = `<span>Usar cliente nuevo</span><strong>${escaparHtml(busqueda)}</strong>`;
    nuevo.addEventListener("click", () => seleccionarClienteLavada(busqueda));
    resultados.appendChild(nuevo);
  }

  if (!busqueda && coincidencias.length === 0) {
    resultados.innerHTML = '<p class="clientes-vacio">Escribe el nombre completo para agregar un nuevo cliente.</p>';
  }
}

function seleccionarClienteLavada(nombre) {
  clienteLavadaSeleccionado = nombre.trim();
  $("nombreClienteSeleccionado").textContent = clienteLavadaSeleccionado;
  $("lavadaPasoCliente").hidden = true;
  $("lavadaPasoSeleccionado").hidden = false;
  lavadaTemporal = {};
  pintarCatalogoLavadas();
  actualizarFacturaTemporal();
}

function volverSeleccionClienteLavada() {
  $("lavadaPasoSeleccionado").hidden = true;
  $("lavadaPasoCliente").hidden = false;
  $("buscarCliente").value = clienteLavadaSeleccionado;
  mostrarClientesLavada();
  $("buscarCliente").focus();
}

function pintarCatalogoLavadas() {
  const contenedor = $("catalogoLavadas");
  const catalogoVisible = CONFIG.CATALOGO_LAVADAS.filter(prenda =>
    !prenda.requiereCamuflado || (lavadaTemporal.camuflado || 0) > 0
  );

  contenedor.innerHTML = catalogoVisible.map(prenda => `
    <article class="prenda ${prenda.requiereCamuflado ? "prenda-extra" : ""}" data-prenda="${prenda.id}">
      <div class="prenda-info">
        <strong>${escaparHtml(prenda.nombre)}</strong>
        <span>${Resumen.dinero(prenda.precio)}</span>
      </div>
      <div class="cantidad-control">
        <button type="button" data-cantidad="menos" data-prenda="${prenda.id}" aria-label="Quitar ${escaparHtml(prenda.nombre)}">−</button>
        <strong id="cantidad-${prenda.id}">${lavadaTemporal[prenda.id] || 0}</strong>
        <button type="button" data-cantidad="mas" data-prenda="${prenda.id}" aria-label="Agregar ${escaparHtml(prenda.nombre)}">+</button>
      </div>
    </article>
  `).join("");
}

function actualizarFacturaTemporal() {
  let cantidad = 0;
  let total = 0;

  if ((lavadaTemporal.camuflado || 0) === 0 && lavadaTemporal["buso-verde-extra"] > 0) {
    lavadaTemporal["buso-verde-extra"] = 0;
  }

  pintarCatalogoLavadas();

  CONFIG.CATALOGO_LAVADAS.forEach(prenda => {
    const cantidadPrenda = lavadaTemporal[prenda.id] || 0;
    cantidad += cantidadPrenda;
    total += cantidadPrenda * prenda.precio;
  });

  $("lavadaCantidadArticulos").textContent = cantidad;
  $("lavadaTotal").textContent = Resumen.dinero(total);
  $("guardarLavadaPendiente").disabled = cantidad === 0;
}

function guardarLavadaPendiente() {
  const items = CONFIG.CATALOGO_LAVADAS
    .filter(prenda => lavadaTemporal[prenda.id] > 0)
    .map(prenda => ({
      id: prenda.id,
      nombre: prenda.nombre,
      cantidad: lavadaTemporal[prenda.id],
      precioUnitario: prenda.precio,
      subtotal: lavadaTemporal[prenda.id] * prenda.precio
    }));

  if (!clienteLavadaSeleccionado || items.length === 0) return;

  const total = items.reduce((suma, item) => suma + item.subtotal, 0);
  Storage.add("lavadas", {
    fecha: Resumen.hoy(),
    registradoEn: new Date().toISOString(),
    cliente: clienteLavadaSeleccionado,
    descripcion: items.map(item => `${item.cantidad} ${item.nombre}`).join(", "),
    items,
    monto: total,
    total,
    estado: "pendiente",
    pagadoEn: null,
    metodoPago: null
  });

  cerrarDialogo("dialogLavada");
  actualizarTableroLavadas();
}

function lavadasPendientes() {
  return (Storage.list("lavadas") || [])
    .filter(registro => registro.estado === "pendiente")
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

function actualizarTableroLavadas() {
  actualizar();
  const pendientes = lavadasPendientes();
  $("cantidadPendientes").textContent = pendientes.length;
  $("abrirPendientes").disabled = false;
}

function abrirPendientes() {
  const lista = $("pendientesLista");
  const pendientes = lavadasPendientes();

  if (pendientes.length === 0) {
    lista.innerHTML = '<p class="clientes-vacio">No hay lavadas pendientes por pagar.</p>';
  } else {
    lista.innerHTML = pendientes.map(registro => `
      <button type="button" class="pendiente-item" data-factura-id="${registro.id}">
        <span>
          <strong>${escaparHtml(registro.cliente)}</strong>
          <small>${Resumen.fechaLegible(registro.fecha)}</small>
        </span>
        <strong>${Resumen.dinero(registro.total ?? registro.monto ?? 0)}</strong>
      </button>
    `).join("");
  }

  $("dialogPendientes").showModal();
}

function abrirFactura(id) {
  const lavada = (Storage.list("lavadas") || []).find(registro => registro.id === id);
  if (!lavada) return;

  facturaActivaId = id;
  $("facturaCliente").textContent = lavada.cliente;
  $("facturaFecha").textContent = fechaHoraRegistro(lavada);

  const items = lavada.items && lavada.items.length ? lavada.items : [{
    nombre: lavada.descripcion || "Lavada",
    cantidad: 1,
    precioUnitario: lavada.monto,
    subtotal: lavada.monto
  }];

  $("facturaItems").innerHTML = items.map(item => `
    <div class="factura-item">
      <span>${escaparHtml(item.nombre)} × ${item.cantidad}</span>
      <strong>${Resumen.dinero(item.subtotal)}</strong>
    </div>
  `).join("");

  $("facturaTotal").textContent = Resumen.dinero(lavada.total ?? lavada.monto ?? 0);
  $("qrContenedor").hidden = true;
  $("pagoOpciones").hidden = false;
  $("pagoConfirmado").hidden = true;
  $("confirmarPago").hidden = false;
  $("mostrarNequi").disabled = false;
  $("mostrarBreB").disabled = false;
  $("mostrarNequi").classList.remove("seleccionado");
  $("mostrarBreB").classList.remove("seleccionado");
  metodoPagoSeleccionado = null;
  $("dialogPendientes").close();
  $("dialogFactura").showModal();
}

function mostrarQR(metodo) {
  const lavada = (Storage.list("lavadas") || []).find(registro => registro.id === facturaActivaId);
  if (!lavada) return;

  metodoPagoSeleccionado = metodo;
  $("pagoOpciones").querySelectorAll(".btn-pago").forEach(boton => {
    boton.classList.toggle("seleccionado", boton.id === (metodo === "Nequi" ? "mostrarNequi" : "mostrarBreB"));
  });

  const total = lavada.total ?? lavada.monto ?? 0;
  const destino = metodo === "Nequi" ? CONFIG.NEQUI_DESTINO : CONFIG.BREB_DESTINO;
  const contenido = destino
    ? `${metodo}|DESTINO:${destino}|VALOR:${total}|REFERENCIA:${lavada.id}`
    : `${metodo}|VALOR:${total}|REFERENCIA:${lavada.id}|CONFIGURA_EL_DESTINO`;

  $("qrTitulo").textContent = `Código QR ${metodo}`;
  $("qrDetalle").textContent = destino
    ? `Destino: ${destino} · Total: ${Resumen.dinero(total)} · Referencia: ${lavada.id}`
    : `Agrega el destino ${metodo} en js/config.js. Referencia: ${lavada.id}`;
  $("qrImagen").src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(contenido)}`;
  $("qrContenedor").hidden = false;
}

function confirmarPagoLavada() {
  if (!facturaActivaId) return;

  if (!metodoPagoSeleccionado) {
    alert("Selecciona Nequi o Bre-B antes de confirmar el pago.");
    return;
  }

  Storage.update("lavadas", facturaActivaId, {
    estado: "confirmado",
    pagadoEn: new Date().toISOString(),
    metodoPago: metodoPagoSeleccionado
  });

  metodoPagoSeleccionado = null;
  cerrarDialogo("dialogFactura");
  facturaActivaId = null;
  actualizarTableroLavadas();
}

function abrirLavadas() {
  $("buscarCliente").value = "";
  clienteLavadaSeleccionado = "";
  lavadaTemporal = {};
  $("lavadaPasoSeleccionado").hidden = true;
  $("lavadaPasoCliente").hidden = false;
  mostrarClientesLavada();
  $("dialogLavada").showModal();
  $("buscarCliente").focus();
}

$("buscarCliente").addEventListener("input", mostrarClientesLavada);
$("buscarCliente").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  e.preventEvent?.();
  e.preventDefault();
  const nombre = $("buscarCliente").value.trim();
  if (nombre) seleccionarClienteLavada(nombre);
});
$("cambiarCliente").addEventListener("click", volverSeleccionClienteLavada);

$("catalogoLavadas").addEventListener("click", e => {
  const boton = e.target.closest("[data-cantidad]");
  if (!boton) return;

  const id = boton.dataset.prenda;
  const actual = lavadaTemporal[id] || 0;
  lavadaTemporal[id] = boton.dataset.cantidad === "mas"
    ? actual + 1
    : Math.max(0, actual - 1);
  actualizarFacturaTemporal();
});

$("guardarLavadaPendiente").addEventListener("click", guardarLavadaPendiente);
$("abrirPendientes").addEventListener("click", abrirPendientes);

$("pendientesLista").addEventListener("click", e => {
  const item = e.target.closest("[data-factura-id]");
  if (item) abrirFactura(item.dataset.facturaId);
});

$("mostrarNequi").addEventListener("click", () => mostrarQR("Nequi"));
$("mostrarBreB").addEventListener("click", () => mostrarQR("Bre-B"));
$("confirmarPago").addEventListener("click", confirmarPagoLavada);

actualizarTableroLavadas();

// Pintar el historial completo: lavadas y gastos, filtrado por periodo y tipo.
function pintarHistorialLavadas() {
  const lavadas = Resumen.filtrar(Storage.list("lavadas") || [], periodo).map(registro => ({
    tipo: "Lavada",
    tipoClave: "lavadas",
    fechaOrden: registro.registradoEn || `${registro.fecha}T23:59:59`,
    detalle: `${escaparHtml(registro.cliente || "Sin cliente")} · ${escaparHtml(registro.descripcion || "Lavada")}`,
    valor: registro.total ?? registro.monto ?? 0,
    estado: registro.estado === "pendiente" ? "Pendiente" : "Pagada",
    claseEstado: registro.estado === "pendiente" ? "pendiente" : "pagada",
    lavadaId: registro.id
  }));

  const gastos = Resumen.filtrar(Storage.list("gastos") || [], periodo).map(registro => ({
    tipo: "Gasto",
    tipoClave: "gastos",
    fechaOrden: registro.registradoEn || `${registro.fecha}T23:59:59`,
    detalle: escaparHtml(registro.concepto || "Gasto"),
    valor: registro.monto || 0,
    estado: "Registrado",
    claseEstado: "gasto",
    lavadaId: null
  }));

  let registros = [...lavadas, ...gastos];
  if (filtroHistorial !== "todo") {
    registros = registros.filter(registro => registro.tipoClave === filtroHistorial);
  }

  registros.sort((a, b) => new Date(b.fechaOrden).getTime() - new Date(a.fechaOrden).getTime());
  $("cantidadHistorial").textContent = `${registros.length} ${registros.length === 1 ? "registro" : "registros"}`;

  if (registros.length === 0) {
    $("tablaHistorialLavadas").innerHTML = '<tr><td colspan="6" class="vacio">No hay registros en este periodo.</td></tr>';
    return;
  }

  $("tablaHistorialLavadas").innerHTML = registros.map(registro => {
    const registroLavada = registro.lavadaId
      ? (Storage.list("lavadas") || []).find(lavada => lavada.id === registro.lavadaId)
      : null;
    const fechaHora = registroLavada
      ? fechaHoraRegistro(registroLavada)
      : formatearFechaHora(registro.fechaOrden);

    return `
      <tr>
        <td><strong>${registro.tipo}</strong></td>
        <td>${fechaHora}</td>
        <td>${registro.detalle}</td>
        <td class="num"><strong class="${registro.tipoClave === "gastos" ? "valor-gasto" : ""}">${Resumen.dinero(registro.valor)}</strong></td>
        <td><span class="estado ${registro.claseEstado}">${registro.estado}</span></td>
        <td>${registro.lavadaId ? `<button type="button" class="btn-ver-factura" data-ver-factura="${registro.lavadaId}">Ver</button>` : ""}</td>
      </tr>
    `;
  }).join("");
}

function formatearFechaHora(fechaISO) {
  const fecha = new Date(fechaISO);
  if (Number.isNaN(fecha.getTime())) return "Fecha no registrada";
  return `${fecha.toLocaleDateString(CONFIG.LOCALE, { day: "numeric", month: "short", year: "numeric" })} · ${fecha.toLocaleTimeString(CONFIG.LOCALE, { hour: "2-digit", minute: "2-digit", hour12: true })}`;
}

$("tablaHistorialLavadas").addEventListener("click", e => {
  const boton = e.target.closest("[data-ver-factura]");
  if (!boton) return;

  const lavada = (Storage.list("lavadas") || []).find(registro => registro.id === boton.dataset.verFactura);
  if (!lavada) return;

  if (lavada.estado === "pendiente") {
    abrirFactura(lavada.id);
  } else {
    abrirFacturaConfirmada(lavada);
  }
});

function abrirFacturaConfirmada(lavada) {
  facturaActivaId = lavada.id;
  $("facturaCliente").textContent = lavada.cliente;
  $("facturaFecha").textContent = fechaHoraRegistro(lavada);

  const items = lavada.items && lavada.items.length ? lavada.items : [{
    nombre: lavada.descripcion || "Lavada",
    cantidad: 1,
    subtotal: lavada.monto
  }];

  $("facturaItems").innerHTML = items.map(item => `
    <div class="factura-item">
      <span>${escaparHtml(item.nombre)} × ${item.cantidad}</span>
      <strong>${Resumen.dinero(item.subtotal)}</strong>
    </div>
  `).join("");

  $("facturaTotal").textContent = Resumen.dinero(lavada.total ?? lavada.monto ?? 0);
  $("qrContenedor").hidden = true;
  $("pagoOpciones").hidden = true;
  $("pagoConfirmado").hidden = false;
  $("metodoPagoConfirmado").textContent = lavada.metodoPago || "No registrado";
  $("horaConfirmacionPago").textContent = lavada.pagadoEn
    ? new Date(lavada.pagadoEn).toLocaleTimeString(CONFIG.LOCALE, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      })
    : "No registrada";
  $("confirmarPago").hidden = true;
  $("dialogFactura").showModal();
}

function fechaHoraRegistro(lavada) {
  const fecha = Resumen.fechaLegible(lavada.fecha);

  if (!lavada.registradoEn) return `${fecha} · Hora no registrada`;

  const hora = new Date(lavada.registradoEn).toLocaleTimeString(CONFIG.LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });

  return `${fecha} · ${hora}`;
}

$("botonHistorial").addEventListener("click", () => {
  const contenido = $("contenidoHistorial");
  const abierto = contenido.hidden;

  contenido.hidden = !abierto;
  $("botonHistorial").classList.toggle("abierto", abierto);
  $("botonHistorial").setAttribute("aria-expanded", String(abierto));
});

$("filtroHistorial").addEventListener("change", e => {
  filtroHistorial = e.target.value;
  pintarHistorialLavadas();
});
