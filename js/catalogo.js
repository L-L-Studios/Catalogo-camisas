// catalogo.js — Catálogo con Firebase, paginación, filtros y búsqueda (optimizado)
(function () {
    const contenedor = document.getElementById("section-catalogo-completo");
    const paginacion = document.getElementById("paginacion");
    const navCategorias = document.querySelector(".nav-categorias");
    const inputBusqueda = document.querySelector(".input__search");
    if (!contenedor) return;

    const POR_PAGINA = 9;
    let CATALOGO = [];
    let FILTRADOS = [];
    let pagina = 1;
    let categoriaActiva = "todas";

    const slug = c => "cat-" + String(c || "general").toLowerCase().trim().replace(/\s+/g, "-");
    const normalizar = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

    /* ---------- BÚSQUEDA FLEXIBLE (sin acentos, por palabras) ---------- */
    function coincide(busqueda, texto) {
        if (!busqueda) return true;
        const b = normalizar(busqueda);
        const t = normalizar(texto);
        if (t.includes(b)) return true;
        const palabrasT = t.split(/\s+/);
        return b.split(/\s+/).some(pb => palabrasT.some(pt => pt.includes(pb) || pb.includes(pt)));
    }

    function aplicarFiltros() {
        const q = inputBusqueda ? inputBusqueda.value.trim() : "";
        FILTRADOS = CATALOGO.filter(p => {
            const okCat = categoriaActiva === "todas" || slug(p.categoria) === categoriaActiva;
            const okBusq = !q || coincide(q, p.titulo) || coincide(q, p.categoria);
            return okCat && okBusq;
        });
        pagina = 1;
        render();
    }

    /* ---------- CATEGORÍAS ---------- */
    function renderCategorias() {
        const unicas = [...new Set(CATALOGO.map(p => (p.categoria || "").trim()).filter(Boolean))];
        navCategorias.querySelectorAll('.btn-cat:not([data-cat="todas"])').forEach(b => b.remove());
        const frag = document.createDocumentFragment();
        unicas.forEach(cat => {
            const b = document.createElement("button");
            b.className = "btn-cat";
            b.dataset.cat = slug(cat);
            b.textContent = cat;
            frag.appendChild(b);
        });
        navCategorias.appendChild(frag);
    }

    // Un solo listener para todos los botones (delegación)
    navCategorias?.addEventListener("click", e => {
        const btn = e.target.closest(".btn-cat");
        if (!btn) return;
        navCategorias.querySelectorAll(".btn-cat").forEach(b => b.classList.toggle("active", b === btn));
        categoriaActiva = btn.dataset.cat;
        irAlCatalogo();
        aplicarFiltros();
    });

    function irAlCatalogo() {
        const sec = document.querySelector(".catalogo");
        if (sec) window.scrollTo({ top: sec.offsetTop - 100, behavior: "smooth" });
    }

    /* ---------- TARJETAS ---------- */
    function tarjetaHTML(c, i) {
        const img = c.imagen;
        const srcset = cldSrcset(img, [400, 600, 800]);
        // Las 3 primeras se cargan de inmediato (son lo primero que se ve); el resto bajo demanda
        const carga = i < 3 ? 'loading="eager" fetchpriority="' + (i === 0 ? "high" : "auto") + '"' : 'loading="lazy"';
        return `
      <a href="producto.html?id=${encodeURIComponent(c.id)}" class="link-card">
        <div class="card-camisa card-index" data-id="${escapeHTML(c.id)}" data-categoria="${slug(c.categoria)}">
          <span class="categoria-camisa">${escapeHTML(c.categoria || "General")}</span>
          <img src="${cldImg(img, 600)}"
               ${srcset ? `srcset="${srcset}" sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw"` : ""}
               width="600" height="900" ${carga} decoding="async"
               alt="${escapeHTML(c.titulo)}" class="img-card"
               onerror="this.onerror=null;this.src='images/color.png'">
          <section class="section-camisa">
            <h2 class="lbl-nombre-camisa">${escapeHTML(c.titulo)}</h2>
            <h2 class="price-camisa">$${formatoPrecio(c.precio)}</h2>
          </section>
        </div>
      </a>`;
    }

    function render() {
        if (!FILTRADOS.length) {
            mostrarNoEncontrado();
            return;
        }
        const inicio = (pagina - 1) * POR_PAGINA;
        const items = FILTRADOS.slice(inicio, inicio + POR_PAGINA);

        contenedor.innerHTML = `<div class="grid-catalogo">${items.map(tarjetaHTML).join("")}</div>`;
        renderPaginacion();
        renderInfo();

        window.BookmarkInit?.();
        document.dispatchEvent(new CustomEvent("catalogo:renderizado"));
    }

    function renderInfo() {
        document.querySelector(".paginacion-info")?.remove();
        const total = FILTRADOS.length;
        const totalPag = Math.ceil(total / POR_PAGINA);
        const ini = (pagina - 1) * POR_PAGINA + 1;
        const fin = Math.min(pagina * POR_PAGINA, total);
        const div = document.createElement("div");
        div.className = "paginacion-info mt-2 text-center text-white opacity-75";
        div.style.fontSize = "0.9rem";
        div.textContent = `Mostrando ${ini}-${fin} de ${total} camisas (Página ${pagina} de ${totalPag})`;
        document.querySelector(".pagination-container")?.insertAdjacentElement("beforebegin", div);
    }

    /* ---------- PAGINACIÓN ---------- */
    function renderPaginacion() {
        if (!paginacion) return;
        const totalPag = Math.ceil(FILTRADOS.length / POR_PAGINA);
        if (totalPag <= 1) {
            paginacion.innerHTML = "";
            paginacion.style.display = "none";
            return;
        }
        paginacion.style.display = "flex";

        const max = window.innerWidth < 768 ? 3 : 5;
        let ini = Math.max(1, pagina - Math.floor(max / 2));
        let fin = Math.min(totalPag, ini + max - 1);
        if (fin - ini + 1 < max) ini = Math.max(1, fin - max + 1);

        let html = `<li class="page-item ${pagina === 1 ? "disabled" : ""}">
      <a class="page-link" href="#" data-pag="${pagina - 1}" aria-label="Anterior">&laquo;</a></li>`;
        for (let i = ini; i <= fin; i++) {
            html += `<li class="page-item ${i === pagina ? "active" : ""}">
        <a class="page-link" href="#" data-pag="${i}">${i}</a></li>`;
        }
        html += `<li class="page-item ${pagina === totalPag ? "disabled" : ""}">
      <a class="page-link" href="#" data-pag="${pagina + 1}" aria-label="Siguiente">&raquo;</a></li>`;
        paginacion.innerHTML = html;
    }

    paginacion?.addEventListener("click", e => {
        const a = e.target.closest("[data-pag]");
        if (!a) return;
        e.preventDefault();
        const n = Number(a.dataset.pag);
        const totalPag = Math.ceil(FILTRADOS.length / POR_PAGINA);
        if (n < 1 || n > totalPag || n === pagina) return;
        pagina = n;
        render();
        irAlCatalogo();
    });

    /* ---------- NO ENCONTRADO ---------- */
    function mostrarNoEncontrado() {
        const q = inputBusqueda ? inputBusqueda.value.trim() : "";
        document.querySelector(".paginacion-info")?.remove();
        if (paginacion) { paginacion.innerHTML = ""; paginacion.style.display = "none"; }

        contenedor.innerHTML = `
      <div class="tarjeta-wrapper-3d">
        <div class="tarjeta-back"></div>
        <div class="tarjeta-recip">
          <div class="imagen-superior">
            <img src="images/camisa-not-found2.png" alt="Camisa no encontrada" loading="lazy">
            <div class="icono-error">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#fff" stroke-width="2"/>
                <line x1="12" y1="7" x2="12" y2="13" stroke="#fff" stroke-width="2"/>
                <circle cx="12" cy="17" r="1.5" fill="#fff"/>
              </svg>
            </div>
          </div>
          <div class="contenido-recip">
            <h2 class="titulo-recip">Camisa no encontrada</h2>
            <p class="desc-recip">
              ${q ? `No pudimos encontrar "<strong>${escapeHTML(q)}</strong>"` : "No hay productos en esta categoría"}<br><br>
              Intenta con otras palabras o revisa la ortografía.
            </p>
          </div>
        </div>
      </div>`;
        activarMovimiento3D();
    }

    // Efecto 3D solo en equipos con mouse, y limitado a 1 actualización por cuadro
    function activarMovimiento3D() {
        const card = contenedor.querySelector(".tarjeta-recip");
        if (!card || !window.matchMedia("(hover: hover)").matches) return;
        let pendiente = false;
        card.addEventListener("mousemove", e => {
            if (pendiente) return;
            pendiente = true;
            requestAnimationFrame(() => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                card.style.transform = `rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`;
                pendiente = false;
            });
        });
        card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    }

    /* ---------- BÚSQUEDA ---------- */
    if (inputBusqueda) {
        let t;
        inputBusqueda.addEventListener("input", () => {
            clearTimeout(t);
            t = setTimeout(aplicarFiltros, 250);
        });
        inputBusqueda.addEventListener("keydown", e => {
            if (e.key === "Enter") { clearTimeout(t); aplicarFiltros(); }
        });
    }

    /* ---------- FECHA "PEDIDOS DISPONIBLES DESDE" ---------- */
    async function cargarFechaProxima(db) {
        const el = document.getElementById("texto-proxima-entrega");
        if (!el) return;
        try {
            const cfg = await db.obtenerConfig();
            const fechaStr = cfg.proxima_entrega; // formato "YYYY-MM-DD"
            if (!fechaStr) { el.textContent = "Próximamente"; return; }

            const fecha = new Date(fechaStr + "T00:00:00");
            const hoy = new Date();
            const hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
            const dias = Math.round((fecha - hoy0) / 86400000);

            if (dias < 0) el.textContent = "Los pedidos estarán disponibles próximamente";
            else if (dias === 0) el.textContent = "¡Hoy!";
            else if (dias === 1) el.textContent = "Mañana";
            else if (dias <= 7) el.textContent = `En ${dias} días`;
            else el.textContent = fecha.toLocaleDateString("es-SV", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        } catch (e) {
            console.error("Error cargando fecha:", e);
            el.textContent = "Próximamente";
        }
    }

    /* ---------- INICIO ---------- */
    (async function iniciar() {
        contenedor.innerHTML = '<p class="text-center text-white opacity-75 py-5">Cargando catálogo...</p>';
        const db = await window.vrxDB;
        cargarFechaProxima(db);

        // Si el administrador cambia la fecha en otra pestaña del mismo navegador
        window.addEventListener("storage", e => {
            if (e.key === "fecha-proxima-actualizada") cargarFechaProxima(db);
        });

        try {
            CATALOGO = await db.obtenerCatalogo();
            FILTRADOS = [...CATALOGO];
            renderCategorias();
            render();
        } catch (e) {
            console.error("Error cargando catálogo:", e);
            contenedor.innerHTML = '<p class="text-center text-white py-5">No se pudo cargar el catálogo. Intenta recargar la página.</p>';
        }
    })();
})();