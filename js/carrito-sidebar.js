// carrito-sidebar.js — Carrito lateral (máx. 10 camisas en total)
(function () {
  const sidebar = document.getElementById("carritoSidebar");
  const overlay = document.getElementById("carritoOverlay");
  if (!sidebar || !overlay) return;

  const KEY = "camisas_seleccionadas";
  const MAX = window.VRX_CONFIG?.maxCamisasPedido || 10;

  const getCarrito = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
  const saveCarrito = c => {
    localStorage.setItem(KEY, JSON.stringify(c));
    window.dispatchEvent(new CustomEvent("camisas:update"));
  };
  const totalCamisas = c => c.reduce((t, i) => t + (Number(i.cantidad) || 1), 0);

  function actualizarContadores(n) {
    document.querySelectorAll(".contador").forEach(el => { el.textContent = n; });
  }

  /* ---------- ABRIR / CERRAR ---------- */
  window.toggleCarrito = function (show) {
    if (show === undefined) show = !sidebar.classList.contains("active");
    sidebar.classList.toggle("active", show);
    overlay.classList.toggle("active", show);
    document.body.style.overflow = show ? "hidden" : "";
    if (show) actualizarVista();
  };

  window.verificarLimiteCarrito = function (producto) {
    return totalCamisas(getCarrito()) + (Number(producto.cantidad) || 1) > MAX;
  };

  /* ---------- AGREGAR ---------- */
  window.agregarAlCarrito = function (producto) {
    const carrito = getCarrito();
    const cant = Number(producto.cantidad) || 1;

    if (totalCamisas(carrito) + cant > MAX) {
      Swal.fire({ icon: "warning", title: "Límite alcanzado", text: `Máximo ${MAX} camisas por pedido.`, timer: 3000 });
      return false;
    }

    const existe = carrito.some(i =>
      String(i.id) === String(producto.id) && i.talla === producto.talla && i.color === producto.color);
    if (existe) {
      Swal.fire({ icon: "info", title: "Ya está en el pedido", text: "Esta camisa ya está en tu carrito de pedido", timer: 1500 });
      return false;
    }

    carrito.push(producto);
    saveCarrito(carrito);
    if (sidebar.classList.contains("active")) actualizarVista();

    Swal.fire({
      toast: true, position: "top-end", icon: "success",
      title: "Camisa agregada",
      text: `(${totalCamisas(carrito)}/${MAX} camisas totales)`,
      showConfirmButton: false, timer: 1500
    });
    return true;
  };

  /* ---------- ELIMINAR ---------- */
  window.eliminarDelCarrito = function (index) {
    const carrito = getCarrito();
    if (index < 0 || index >= carrito.length) return;

    Swal.fire({
      title: "¿Eliminar del pedido?",
      text: `¿Quieres eliminar "${carrito[index].nombre}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#CB2D2D",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar"
    }).then(r => {
      if (!r.isConfirmed) return;
      carrito.splice(index, 1);
      saveCarrito(carrito);
      actualizarVista();
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Eliminado del pedido", showConfirmButton: false, timer: 1500 });
    });
  };

  /* ---------- VISTA ---------- */
  function actualizarVista() {
    const lista = document.getElementById("listaCarrito");
    const totalEl = document.getElementById("totalCarrito");
    if (!lista) return;

    const carrito = getCarrito();
    const n = totalCamisas(carrito);
    actualizarContadores(n);

    if (!carrito.length) {
      lista.innerHTML = `
        <div class="carrito-vacio">
          <i class="ph ph-shopping-cart-simple" style="font-size:48px;opacity:.3"></i>
          <p>No hay camisas en el carrito de pedido</p>
        </div>`;
      if (totalEl) totalEl.textContent = "0.00";
      return;
    }

    let total = 0;
    const items = carrito.map((item, i) => {
      const sub = (Number(item.precio) || 0) * (Number(item.cantidad) || 1);
      total += sub;
      return `
        <div class="carrito-item">
          <img src="${cldImg(item.imagen, 128)}" alt="${escapeHTML(item.nombre)}" width="64" height="64"
               loading="lazy" onerror="this.onerror=null;this.src='images/color.png'">
          <div class="carrito-item-info">
            <div class="carrito-item-titulo">${escapeHTML(item.nombre)}</div>
            <div class="carrito-item-desc">
              Talla: ${escapeHTML(item.talla || "No especificada")} |
              Color: ${escapeHTML(item.color || "No especificado")}
            </div>
            <div class="carrito-item-cantidad">Cantidad: ${Number(item.cantidad) || 1}</div>
            ${item.costo_extra ? `<div class="carrito-item-costo-extra"><small><strong>Extra:</strong> ${escapeHTML(item.costo_extra)}</small></div>` : ""}
            <div class="carrito-item-subtotal">$${formatoPrecio(sub)}</div>
          </div>
          <button class="carrito-item-eliminar" data-index="${i}" aria-label="Eliminar">&times;</button>
        </div>`;
    }).join("");

    lista.innerHTML = `<div class="carrito-contador-info"><small>Total de camisas: ${n}/${MAX}</small></div>` + items;
    if (totalEl) totalEl.textContent = formatoPrecio(total);
  }

  /* ---------- EVENTOS ---------- */
  document.getElementById("listaCarrito")?.addEventListener("click", e => {
    const btn = e.target.closest(".carrito-item-eliminar");
    if (btn) window.eliminarDelCarrito(Number(btn.dataset.index));
  });

  document.querySelectorAll(".btn-carrito, .popup-carrito, .btn-carrito-producto")
    .forEach(b => b.addEventListener("click", () => window.toggleCarrito(true)));
  document.getElementById("cerrarCarrito")?.addEventListener("click", () => window.toggleCarrito(false));
  overlay.addEventListener("click", () => window.toggleCarrito(false));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && sidebar.classList.contains("active")) window.toggleCarrito(false);
  });

  window.addEventListener("camisas:update", () => {
    actualizarContadores(totalCamisas(getCarrito()));
    if (sidebar.classList.contains("active")) actualizarVista();
  });

  actualizarVista();
})();