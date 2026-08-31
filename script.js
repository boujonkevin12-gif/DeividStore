/* ================================================================
   DEIVID STORE — Script unificado (index + skins)
   ================================================================ */
const dolarReferencia = 1512;
const instagramUrl = "https://www.instagram.com/direct/t/17843303906282727/";
const stockSheetUrl = "https://docs.google.com/spreadsheets/d/1HRPiK0KSvysVYEW15cDq862jaJcfgXtDGZ-Fjc7p8kA/export?format=csv&gid=551975215";
const URL_OFERTAS = "https://docs.google.com/spreadsheets/d/1HRPiK0KSvysVYEW15cDq862jaJcfgXtDGZ-Fjc7p8kA/export?format=csv&gid=914980421";
const URL_RIFAS = "https://docs.google.com/spreadsheets/d/1HRPiK0KSvysVYEW15cDq862jaJcfgXtDGZ-Fjc7p8kA/export?format=csv&gid=768167741";
const tiempoActualizacion = 30000;

// Detectar página
const esSkinsPage = !!document.getElementById("lista-productos");

// Estado
let paginaActual = 1;
const productosPorPagina = 12;
let skins = [];
let carrito = [];
let desgasteActivo = "todos";
let categoriaActiva = "todos";

// Elementos compartidos
const moneda = document.getElementById("moneda");
const cartPanel = document.getElementById("cart-panel");
const cartOverlay = document.getElementById("cart-overlay");
const abrirCartBtn = document.getElementById("abrir-cart-btn");
const cerrarCartBtn = document.getElementById("cerrar-cart-btn");
const contadorCart = document.getElementById("contador-cart");
const cartItemsContainer = document.getElementById("cart-items");
const cartTotalPrecio = document.getElementById("cart-total-precio");
const tradeLinkInput = document.getElementById("trade-link-input");
const finalizarCompraBtn = document.getElementById("finalizar-compra-btn");
const ofertasContainer = document.getElementById("ofertas-container");
const statSkins = document.getElementById("stat-skins");
const totalCount = document.getElementById("total-count");
const contenidoRifa = document.getElementById("contenido-rifa");

// Elementos skins page
const listaProductos = document.getElementById("lista-productos");
const contadorProductos = document.getElementById("contador-productos");
const paginacionContainer = document.getElementById("paginacion");
const buscar = document.getElementById("buscar");
const precioMin = document.getElementById("precio-min");
const precioMax = document.getElementById("precio-max");
const ordenar = document.getElementById("ordenar");
const desgasteBotones = esSkinsPage ? document.querySelectorAll("[data-wear]") : [];
const categoriaBotones = esSkinsPage ? document.querySelectorAll("[data-category]") : [];

const formatoPesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const formatoDolares = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* ================================================================
   UTILIDADES
   ================================================================ */
function precioPrincipal(precio) {
    if (moneda && moneda.value === "USD") return formatoDolares.format(precio / dolarReferencia);
    return formatoPesos.format(precio);
}

function normalizar(texto) {
    return String(texto || "").toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normalizarCategoria(tipo) {
    const v = normalizar(tipo);
    const map = {
        cuchillo: "cuchillos", cuchillos: "cuchillos", knife: "cuchillos", knives: "cuchillos",
        guante: "guantes", guantes: "guantes", glove: "guantes", gloves: "guantes",
        rifle: "rifles", rifles: "rifles", pistola: "pistolas", pistolas: "pistolas",
        subfusil: "subfusiles", subfusiles: "subfusiles", pesada: "pesadas", pesadas: "pesadas",
        agente: "agentes", agentes: "agentes", kit: "kits", kits: "kits", pines: "pines", pin: "pines"
    };
    return map[v] || v;
}

function categoriaPorNombre(nombre) {
    const v = normalizar(nombre);
    const reglas = [
        { c: "cuchillos", p: ["knife", "cuchillo", "karambit", "bayonet", "butterfly", "talon", "stiletto", "skeleton knife"] },
        { c: "guantes", p: ["gloves", "guantes", "hand wraps", "sport gloves", "specialist", "moto", "driver"] },
        { c: "rifles", p: ["ak-47", "ak47", "m4a4", "m4a1", "awp", "aug", "sg 553", "famas", "galil", "ssg"] },
        { c: "pistolas", p: ["glock", "usp", "p2000", "deagle", "desert eagle", "p250", "five-seven", "tec-9"] },
        { c: "subfusiles", p: ["mp9", "mac-10", "mp7", "mp5", "ump-45", "p90", "bizon"] },
        { c: "pesadas", p: ["nova", "xm1014", "mag-7", "negev", "m249"] },
        { c: "agentes", p: ["agent", "agente", "operator"] },
        { c: "kits", p: ["kit", "music kit", "musica"] },
        { c: "pines", p: ["pin", "pins"] }
    ];
    const r = reglas.find(r => r.p.some(p => v.includes(p)));
    return r?.c || "otros";
}

function categoriaSkin(skin) {
    const ct = normalizarCategoria(skin.tipo);
    if (ct && ct !== "skin") return ct;
    return categoriaPorNombre(skin.nombre);
}

function nombreCategoria(c) {
    return { cuchillos: "Cuchillo", guantes: "Guantes", rifles: "Rifle", pistolas: "Pistola", subfusiles: "Subfusil", pesadas: "Pesada", agentes: "Agente", kits: "Kit", pines: "Pin" }[c] || "Skin";
}

function obtenerDiasBloqueo(fechaFinStr) {
    if (!fechaFinStr || fechaFinStr === "-" || fechaFinStr.trim() === "") return 0;
    const fin = new Date(fechaFinStr + "T00:00:00"); const hoy = new Date();
    hoy.setHours(0,0,0,0); fin.setHours(0,0,0,0);
    const d = Math.ceil((fin - hoy) / 864e5);
    return d > 0 ? d : 0;
}

/* ================================================================
   CSV PARSING
   ================================================================ */
function parsearCSV(csv) {
    const filas = []; let fila = []; let celda = ""; let dentro = false;
    for (let i = 0; i < csv.length; i++) {
        const c = csv[i]; const s = csv[i+1];
        if (c === '"' && dentro && s === '"') { celda += '"'; i++; }
        else if (c === '"') { dentro = !dentro; }
        else if (c === "," && !dentro) { fila.push(celda); celda = ""; }
        else if ((c === "\n" || c === "\r") && !dentro) {
            if (c === "\r" && s === "\n") i++;
            fila.push(celda); filas.push(fila); fila = []; celda = "";
        } else { celda += c; }
    }
    if (celda || fila.length) { fila.push(celda); filas.push(fila); }
    return filas.filter(f => f.some(v => v.trim() !== ""));
}

function convertirStock(csv) {
    const filas = parsearCSV(csv);
    if (!filas.length) return [];
    const enc = filas.shift().map(s => s.trim());
    return filas.map(f => {
        const item = {};
        enc.forEach((e, i) => { if (e) item[e] = f[i]?.trim() || ""; });
        return {
            nombre: item["Nombre"] || "", precio: Number(String(item["Precio"]||"").replace(/[^\d]/g,"")) || 0,
            imagen: item["imágen"] || "", desgaste: (item["Exterior"]||"-").toUpperCase(),
            float: item["Float"] || "-", tipo: "Skin", bloqueo: item["Bloqueo"] || "",
            inspect: item["Inspect"] || ""
        };
    }).filter(s => s.nombre && s.precio);
}

/* ================================================================
   CARGAR DATOS
   ================================================================ */
async function cargarStock() {
    if (!stockSheetUrl) return;
    try {
        const r = await fetch(`${stockSheetUrl}&cache=${Date.now()}`);
        if (!r.ok) throw new Error();
        const csv = await r.text();
        const stock = convertirStock(csv);
        if (stock.length) { skins = stock; actualizarTodo(); }
    } catch { actualizarTodo(); }
}

async function cargarRifa() {
    if (!URL_RIFAS || !contenidoRifa) return;
    try {
        const r = await fetch(`${URL_RIFAS}&cache=${Date.now()}`);
        if (!r.ok) throw new Error();
        const csv = await r.text();
        const filas = parsearCSV(csv);
        if (filas.length < 2) return;
        const enc = filas[0].map(s => s.trim());
        const vals = filas[1];
        const d = {};
        enc.forEach((e, i) => { if (e) d[e] = vals[i]?.trim() || ""; });
        const t = d["Titulo"]||"", desc = d["Descripcion"]||"", link = d["LinkInstagram"]||"";
        if (t) {
            contenidoRifa.innerHTML = `<div class="card-rifa-interior">
                <h3>🎁 ${t}</h3><p>${desc}</p>
                <a href="${link}" target="_blank" class="btn-rifa-instagram">🎯 Participar en Instagram</a>
            </div>`;
        }
    } catch {}
}

/* ================================================================
   OFERTAS (Index — carga desde pestaña de Google Sheets)
   ================================================================ */
let ofertas = [];
let ofertasFallback = null;

async function cargarOfertas() {
    if (!URL_OFERTAS || URL_OFERTAS.includes("CAMBIAR_POR_EL_GID_DE_OFERTAS")) return;
    try {
        const r = await fetch(`${URL_OFERTAS}&cache=${Date.now()}`);
        if (!r.ok) throw new Error();
        const csv = await r.text();
        const stock = convertirStock(csv);
        if (stock.length) { ofertas = stock; mostrarOfertas(); }
    } catch {}
}

function mostrarOfertas() {
    if (!ofertasContainer) return;
    if (!ofertas.length) {
        if (!ofertasFallback && skins.length) {
            ofertasFallback = [...skins].sort(() => Math.random() - 0.5).slice(0, 5);
        }
    } else {
        ofertasFallback = null;
    }
    const lista = ofertas.length ? ofertas : (ofertasFallback || skins.slice(0, 5));
    ofertasContainer.innerHTML = lista.map(s => {
        const dl = obtenerDiasBloqueo(s.bloqueo);
        const tag = dl > 0 ? `<span class="fcard-tag">⏳ ${dl} ${dl===1?'día':'días'}</span>` : '';
        const sub = s.nombre.includes('|') ? s.nombre.split('|')[1].trim() : '';
        const inspectBtn = s.inspect ? `<a href="${s.inspect}" target="_blank" class="fbtn-i" title="Inspeccionar en CS2">🔍</a>` : '';
        return `<article class="fcard">
            <div class="fcard-img">${tag}<img src="${s.imagen}" alt="${s.nombre}"></div>
            <div class="fcard-body">
                <h3>${s.nombre.split('|')[0].trim()}</h3>
                <div class="sub">${sub}</div>
                <div class="wear">${s.desgaste}</div>
                <div class="fcard-price">${precioPrincipal(s.precio)}</div>
                <div class="fcard-btns">
                    ${inspectBtn}<button class="fbtn-b" type="button" data-compra="${s.nombre}" data-float="${s.float}">🛒 Comprar</button>
                </div>
            </div>
        </article>`;
    }).join("");
}

/* ================================================================
   CATÁLOGO COMPLETO (Skins page)
   ================================================================ */
function obtenerFiltradas() {
    if (!buscar) return [...skins];
    const busq = normalizar(buscar.value);
    const min = precioMin ? Number(precioMin.value) || 0 : 0;
    const max = precioMax ? Number(precioMax.value) || Infinity : Infinity;
    return skins.filter(s => {
        const okTexto = normalizar(s.nombre).includes(busq) || normalizar(s.tipo).includes(busq);
        const okPrecio = s.precio >= min && s.precio <= max;
        const okDesgaste = desgasteActivo === "todos" || s.desgaste === desgasteActivo;
        const okCat = categoriaActiva === "todos" || categoriaSkin(s) === categoriaActiva;
        return okTexto && okPrecio && okDesgaste && okCat;
    }).sort((a, b) => {
        if (!ordenar) return 0;
        if (ordenar.value === "mayor") return b.precio - a.precio;
        if (ordenar.value === "menor") return a.precio - b.precio;
        if (ordenar.value === "nombre") return a.nombre.localeCompare(b.nombre);
        return 0;
    });
}

function mostrarCatalogo() {
    if (!listaProductos) return;
    const filtradas = obtenerFiltradas();
    if (contadorProductos) contadorProductos.textContent = `${filtradas.length} producto${filtradas.length===1?"":"s"}`;

    if (!filtradas.length) {
        listaProductos.innerHTML = `<div class="sin-resultados">No encontramos skins con esos filtros.</div>`;
        if (paginacionContainer) paginacionContainer.innerHTML = "";
        return;
    }

    const totalPag = Math.ceil(filtradas.length / productosPorPagina) || 1;
    if (paginaActual > totalPag) paginaActual = totalPag;
    const inicio = (paginaActual - 1) * productosPorPagina;
    const visibles = filtradas.slice(inicio, inicio + productosPorPagina);

    listaProductos.innerHTML = visibles.map(s => {
        const dl = obtenerDiasBloqueo(s.bloqueo);
        const candado = dl > 0 ? `<div class="tradelock-tag">🔒 ${dl} ${dl===1?'día':'días'}</div>` : '';
        const inspectBtn = s.inspect ? `<a href="${s.inspect}" target="_blank" class="inspect-link" title="Inspeccionar en CS2">🔍 Inspeccionar</a>` : '';
        return `<article class="card">
            <div class="card-imagen">${candado}<img src="${s.imagen}" alt="${s.nombre}"></div>
            <div class="card-body">
                <h3>${s.nombre}</h3>
                <div class="meta"><span>${nombreCategoria(categoriaSkin(s))}</span><span>${s.desgaste}</span></div>
                <div class="precio">${precioPrincipal(s.precio)}</div>
                <div class="card-float">Float: ${s.float}</div>
                ${inspectBtn}
                <div class="botones">
                    <button class="agregar" type="button" data-compra="${s.nombre}" data-float="${s.float}">+</button>
                    <button class="comprar" type="button" data-compra="${s.nombre}" data-float="${s.float}">Comprar</button>
                </div>
            </div>
        </article>`;
    }).join("");

    if (paginacionContainer) {
        if (totalPag <= 1) { paginacionContainer.innerHTML = ""; return; }
        let html = "";
        for (let i = 1; i <= totalPag; i++) {
            html += `<button type="button" class="btn-pag ${i===paginaActual?'active':''}" data-page="${i}">${i}</button>`;
        }
        paginacionContainer.innerHTML = html;
        paginacionContainer.querySelectorAll("[data-page]").forEach(b => {
            b.addEventListener("click", e => {
                paginaActual = parseInt(e.target.dataset.page);
                mostrarCatalogo();
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        });
    }
}

/* ================================================================
   ACTUALIZAR TODO
   ================================================================ */
function actualizarTodo() {
    mostrarOfertas();
    mostrarCatalogo();
    if (statSkins && skins.length) statSkins.textContent = skins.length;
    if (totalCount) totalCount.textContent = skins.length;
    const cats = ["cuchillos","guantes","rifles","pistolas","subfusiles","pesadas","agentes","kits","pines"];
    cats.forEach(c => {
        const el = document.getElementById("cat-" + c);
        if (el) el.textContent = skins.filter(s => categoriaSkin(s) === c).length;
    });
}

/* ================================================================
   CARRITO
   ================================================================ */
function toggleCart() {
    if (cartPanel && cartOverlay) {
        cartPanel.classList.toggle("open");
        cartOverlay.classList.toggle("open");
    }
}

function actualizarCarritoUI() {
    if (contadorCart) contadorCart.textContent = carrito.length;
    if (!cartItemsContainer || !cartTotalPrecio) return;
    cartItemsContainer.innerHTML = "";
    let total = 0;
    const esUSD = moneda && moneda.value === "USD";
    carrito.forEach((item, i) => {
        const p = esUSD ? item.precio / dolarReferencia : item.precio;
        total += p;
        const div = document.createElement("div");
        div.className = "cart-item";
        div.innerHTML = `
            <img src="${item.imagen}" alt="${item.nombre}">
            <div class="cart-item-info">
                <h4>${item.nombre}</h4>
                <p>${esUSD?'USD':'$'} ${p.toLocaleString(esUSD?'en-US':'es-AR', { maximumFractionDigits: esUSD?2:0, minimumFractionDigits: esUSD?2:0 })}</p>
            </div>
            <button class="btn-remove-item" data-index="${i}">&times;</button>`;
        cartItemsContainer.appendChild(div);
    });
    cartTotalPrecio.textContent = esUSD ? formatoDolares.format(total) : formatoPesos.format(total);
    cartItemsContainer.querySelectorAll(".btn-remove-item").forEach(b => {
        b.addEventListener("click", e => { carrito.splice(parseInt(e.target.dataset.index), 1); actualizarCarritoUI(); });
    });
}

function agregarAlCarrito(nombre, float) {
    const s = skins.find(s => s.nombre === nombre && s.float === float);
    if (!s) return;
    if (carrito.some(c => c.nombre === s.nombre && c.float === s.float && c.precio === s.precio)) {
        alert("Esta skin ya está en tu carrito.");
        return;
    }
    carrito.push(s);
    actualizarCarritoUI();
}

/* ================================================================
   EVENT LISTENERS
   ================================================================ */
if (buscar) buscar.addEventListener("input", () => { paginaActual = 1; mostrarCatalogo(); });
if (precioMin) precioMin.addEventListener("input", () => { paginaActual = 1; mostrarCatalogo(); });
if (precioMax) precioMax.addEventListener("input", () => { paginaActual = 1; mostrarCatalogo(); });
if (ordenar) ordenar.addEventListener("change", () => { paginaActual = 1; mostrarCatalogo(); });

if (moneda) moneda.addEventListener("change", () => { mostrarCatalogo(); mostrarOfertas(); actualizarCarritoUI(); });

desgasteBotones.forEach(b => {
    b.addEventListener("click", () => {
        desgasteActivo = b.dataset.wear;
        desgasteBotones.forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        paginaActual = 1;
        mostrarCatalogo();
    });
});

categoriaBotones.forEach(b => {
    b.addEventListener("click", () => {
        const esActiva = categoriaActiva === b.dataset.category;
        categoriaActiva = esActiva ? "todos" : b.dataset.category;
        categoriaBotones.forEach(x => x.classList.remove("active"));
        if (!esActiva) b.classList.add("active");
        paginaActual = 1;
        mostrarCatalogo();
    });
});

if (abrirCartBtn) abrirCartBtn.addEventListener("click", toggleCart);
if (cerrarCartBtn) cerrarCartBtn.addEventListener("click", toggleCart);
if (cartOverlay) cartOverlay.addEventListener("click", toggleCart);

// Delegación para botones de compra
document.addEventListener("click", e => {
    const btn = e.target.closest("[data-compra]");
    if (!btn) return;
    agregarAlCarrito(btn.dataset.compra, btn.dataset.float);
    if (e.target.classList.contains("comprar") || e.target.classList.contains("fbtn-b")) toggleCart();
});

if (finalizarCompraBtn) {
    finalizarCompraBtn.addEventListener("click", () => {
        if (!carrito.length) return alert("El carrito está vacío.");
        const tl = tradeLinkInput ? tradeLinkInput.value.trim() : "";
        if (!tl || !tl.includes("steamcommunity.com/tradeoffer/new")) {
            alert("Por favor, ingresa un Steam Trade Link válido.");
            if (tradeLinkInput) tradeLinkInput.focus();
            return;
        }
        const esUSD = moneda && moneda.value === "USD";
        let total = 0;
        let msg = "¡Hola Deivid Store! Quiero comprar:\n\n";
        carrito.forEach(item => {
            const dl = obtenerDiasBloqueo(item.bloqueo);
            const lock = dl > 0 ? ` [Bloqueada x ${dl}d]` : '';
            const v = esUSD ? item.precio / dolarReferencia : item.precio;
            total += v;
            const pt = esUSD ? `USD ${v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}` : `$ ${v.toLocaleString('es-AR',{maximumFractionDigits:0})}`;
            msg += `- ${item.nombre} (${item.desgaste}) | Float: ${item.float} -> ${pt}${lock}\n`;
        });
        msg += `\n💰 Total: ${esUSD ? formatoDolares.format(total) : formatoPesos.format(total)}`;
        msg += `\n🔗 Mi Trade Link: ${tl}`;

        if (navigator.clipboard) {
            navigator.clipboard.writeText(msg).then(() => {
                alert("Pedido copiado. Se va a abrir Instagram para que lo envíes.");
                window.open(instagramUrl, "_blank", "noopener");
            }).catch(() => window.open(instagramUrl, "_blank", "noopener"));
        } else {
            window.open(instagramUrl, "_blank", "noopener");
        }
    });
}

/* ================================================================
   MENÚ HAMBURGUESA
   ================================================================ */
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.querySelector(".nav");
if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => navLinks.classList.toggle("abierto"));
}

/* ================================================================
   LEER PARÁMETRO ?cat= para pre-filtrar en skins.html
   ================================================================ */
if (esSkinsPage) {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("cat");
    if (cat) {
        categoriaActiva = cat;
        const btnCat = document.querySelector(`[data-category="${cat}"]`);
        if (btnCat) {
            categoriaBotones.forEach(b => b.classList.remove("active"));
            btnCat.classList.add("active");
        }
    }
}

/* ================================================================
   ARRANQUE
   ================================================================ */
actualizarTodo();
cargarStock();
cargarOfertas();
cargarRifa();
setInterval(cargarStock, tiempoActualizacion);
