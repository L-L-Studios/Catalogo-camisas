// producto.js — Página de producto con Firebase (optimizado)
(function () {
  const container = document.getElementById("producto-container");
  const id = new URLSearchParams(location.search).get("id");
  const navbar = document.querySelector(".navbar-producto");

  // Navbar: scroll pasivo, solo cambia la clase cuando hace falta
  if (navbar) {
    let estado = null, pendiente = false;
    window.addEventListener("scroll", () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        const s = window.scrollY > window.innerHeight * 0.08;
        if (s !== estado) { estado = s; navbar.classList.toggle("scrolled", s); }
        pendiente = false;
      });
    }, { passive: true });
  }

  const noEncontrado = () => {
    container.innerHTML = "<p style='text-align:center;color:#fff;padding:4rem 1rem'>Producto no encontrado</p>";
  };

  if (!id) { noEncontrado(); return; }

  (async function cargar() {
    container.innerHTML = "<p style='text-align:center;color:#fff;padding:4rem 1rem'>Cargando...</p>";
    try {
      const db = await window.vrxDB;
      const p = await db.obtenerCamisa(id);
      if (!p) return noEncontrado();
      document.title = `${p.titulo} - VRX`;
      renderizar(p);
      eventos(p);
    } catch (e) {
      console.error("Error cargando producto:", e);
      noEncontrado();
    }
  })();

  function renderizar(p) {
    const e = escapeHTML;
    const imgs = p.imagenes.length ? p.imagenes : ["images/color.png"];
    const imgTag = (src, i, ancho) => `
      <img src="${cldImg(src, ancho)}" class="img-card" alt="${e(p.titulo)} ${i + 1}"
           width="800" height="1000" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

    container.innerHTML = `
    <div class="card-camisa card-producto">
      <span class="categoria-camisa">${e(p.categoria)}</span>

      <!-- Carrusel móvil (Bootstrap) -->
      <div id="carouselBootstrap" class="carousel slide d-lg-none">
        <div class="carousel-indicators">
          ${imgs.map((_, i) => `
            <button type="button" data-bs-target="#carouselBootstrap" data-bs-slide-to="${i}"
              class="${i === 0 ? "active" : ""}" ${i === 0 ? 'aria-current="true"' : ""} aria-label="Imagen ${i + 1}"></button>`).join("")}
        </div>
        <div class="carousel-inner">
          ${imgs.map((src, i) => `<div class="carousel-item ${i === 0 ? "active" : ""}">${imgTag(src, i, 800)}</div>`).join("")}
        </div>
        <button class="carousel-control-prev" type="button" data-bs-target="#carouselBootstrap" data-bs-slide="prev">
          <span class="carousel-control-prev-icon"></span>
        </button>
        <button class="carousel-control-next" type="button" data-bs-target="#carouselBootstrap" data-bs-slide="next">
          <span class="carousel-control-next-icon"></span>
        </button>
      </div>

      <!-- Carrusel escritorio -->
      <div class="carousel-simple d-none d-lg-block">
        <div class="carousel-simple-inner">
          ${imgs.map((src, i) => `<div class="carousel-simple-item ${i === 0 ? "active" : ""}">${imgTag(src, i, 1000)}</div>`).join("")}
        </div>
        <button class="carousel-simple-btn prev" aria-label="Anterior"><i class="ph ph-caret-left"></i></button>
        <button class="carousel-simple-btn next" aria-label="Siguiente"><i class="ph ph-caret-right"></i></button>
        <div class="carousel-simple-controls">
          ${imgs.map((_, i) => `<div class="carousel-simple-indicator ${i === 0 ? "active" : ""}" data-index="${i}"></div>`).join("")}
        </div>
      </div>

      <section class="section-camisa">
        <h2>${e(p.titulo)}</h2>
        <p>${e(p.descripcion)}</p>
        <h2 class="price-camisa">$${formatoPrecio(p.precio)}</h2>

        <p>Tallas: <strong class="talla-txt">Selecciona</strong></p>
        <div class="tallas-camisa">
          ${p.tallas.map(t => `<div class="tag talla" data-talla="${e(t)}">${e(t)}</div>`).join("")}
        </div>

        <p class="color-lbl">Color: <strong class="color-txt">Selecciona</strong></p>
        <div class="colores-camisa">
          ${p.colores.map(c => `
            <div class="color-dot" style="background:${colorSeguro(c.hex)}" data-color="${e(c.name)}" title="${e(c.name)}"></div>`).join("")}
        </div>

        <div class="cantidad-box">
          <button class="menos" aria-label="Menos">-</button>
          <span class="cantidad">1</span>
          <button class="mas" aria-label="Más">+</button>
        </div>

        <p>Puedes añadir elementos adicionales a tu camisa, <br> con gusto podemos hacerlo por un <strong class="coste-txt">costo extra</strong>. <strong class="lbl-opcional">(opcional)</strong></p>
        <textarea class="costo-extra" name="costo-extra" maxlength="300"
          placeholder="Escribe lo que deseas agregar extra o cambio a tu pedido" rows="3"></textarea>

        <p>Subtotal: $<span id="subtotal">${formatoPrecio(p.precio)}</span></p>
        <button class="btn-seleccionar">Agregar al carrito</button>
      </section>
    </div>`;
  }

  function eventos(p) {
    const MAX = window.VRX_CONFIG?.maxCamisasPedido || 10;
    let cantidad = 1, talla = null, color = null;
    const subtotal = document.getElementById("subtotal");
    const toast = Swal.mixin({ toast: true, position: "top-end", showConfirmButton: false, timer: 1800, timerProgressBar: true });

    // Carrusel escritorio
    const items = container.querySelectorAll(".carousel-simple-item");
    const inds = container.querySelectorAll(".carousel-simple-indicator");
    let actual = 0;
    const mostrar = i => {
      actual = (i + items.length) % items.length;
      items.forEach((el, k) => el.classList.toggle("active", k === actual));
      inds.forEach((el, k) => el.classList.toggle("active", k === actual));
    };
    container.querySelector(".carousel-simple-btn.next")?.addEventListener("click", () => mostrar(actual + 1));
    container.querySelector(".carousel-simple-btn.prev")?.addEventListener("click", () => mostrar(actual - 1));
    inds.forEach((el, k) => el.addEventListener("click", () => mostrar(k)));

    // Tallas y colores (delegación)
    container.querySelector(".tallas-camisa")?.addEventListener("click", ev => {
      const t = ev.target.closest(".tag.talla");
      if (!t) return;
      container.querySelectorAll(".tag.talla").forEach(x => x.classList.toggle("active", x === t));
      talla = t.dataset.talla;
      container.querySelector(".talla-txt").textContent = talla;
    });
    container.querySelector(".colores-camisa")?.addEventListener("click", ev => {
      const c = ev.target.closest(".color-dot");
      if (!c) return;
      container.querySelectorAll(".color-dot").forEach(x => x.classList.toggle("active", x === c));
      color = c.dataset.color;
      container.querySelector(".color-txt").textContent = color;
    });

    const actualizar = () => {
      container.querySelector(".cantidad").textContent = cantidad;
      subtotal.textContent = formatoPrecio(cantidad * p.precio);
    };
    container.querySelector(".mas").addEventListener("click", () => { if (cantidad < MAX) { cantidad++; actualizar(); } });
    container.querySelector(".menos").addEventListener("click", () => { if (cantidad > 1) { cantidad--; actualizar(); } });

    container.querySelector(".btn-seleccionar").addEventListener("click", () => {
      if (!talla || !color) {
        toast.fire({ icon: "info", title: "Selecciona talla y color" });
        return;
      }
      window.agregarAlCarrito({
        id: p.id,
        nombre: p.titulo,
        precio: p.precio,
        talla,
        color,
        cantidad,
        imagen: p.imagenes[0] || "",
        costo_extra: (container.querySelector(".costo-extra")?.value || "").trim().slice(0, 300)
      });
    });
  }
})();