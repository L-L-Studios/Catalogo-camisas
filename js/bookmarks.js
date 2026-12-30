// bookmarks.js — Ícono de camisa en cada tarjeta (marca las que ya están en el pedido)
(function () {
  const KEY = "camisas_seleccionadas";
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
  const enCarrito = id => get().some(item => String(item.id) === String(id));

  const ICONO = `
    <input type="checkbox">
    <div class="bookmark">
      <svg viewBox="0 0 512 512" aria-hidden="true">
        <path d="M499.453,116.763L343.871,59.708c-5.406-1.985-11.41-1.43-16.361,1.508c0,0-4.04,42.46-71.51,42.46s-71.51-42.46-71.51-42.46c-4.951-2.938-10.954-3.492-16.354-1.508l-155.59,57.056c-9.098,3.329-14.262,12.946-12.028,22.364l16.197,68.416c2.148,9.048,10.478,15.237,19.761,14.689l61.864-3.678v206.77c0,15.543,12.598,28.14,28.134,28.14h259.052c15.535,0,28.133-12.598,28.133-28.14v-206.77l61.865,3.678c9.283,0.548,17.612-5.641,19.761-14.689l16.197-68.416c2.234-9.418-2.93-19.035-12.028-22.364z"/>
      </svg>
    </div>`;

  // Se puede llamar en cada cambio de página: solo agrega el ícono a tarjetas que no lo tienen
  function initBookmarks() {
    document.querySelectorAll(".card-camisa.card-index[data-id]").forEach(card => {
      if (card.querySelector(".ui-bookmark")) return;
      const label = document.createElement("label");
      label.className = "ui-bookmark";
      label.setAttribute("data-tooltip", "Puedes quitarla del pedido");
      label.innerHTML = ICONO;
      card.appendChild(label);
      sincronizar(card);
    });
  }

  function sincronizar(card) {
    const input = card.querySelector(".ui-bookmark input");
    const existe = enCarrito(card.dataset.id);
    if (input) input.checked = existe;
    card.classList.toggle("card-selected", existe);
  }

  // Un solo listener para todas las tarjetas
  document.addEventListener("click", e => {
    const label = e.target.closest(".ui-bookmark");
    if (!label) return;
    e.preventDefault();
    e.stopPropagation();

    const card = label.closest(".card-camisa");
    const id = card.dataset.id;

    if (!enCarrito(id)) {
      Swal.fire({
        icon: "info",
        title: "Selecciona desde la tarjeta",
        text: "Abre la tarjeta y elige talla, color y cantidad.",
        toast: true,
        position: "top-end",
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
        showCloseButton: true
      });
      return;
    }

    localStorage.setItem(KEY, JSON.stringify(get().filter(item => String(item.id) !== String(id))));
    window.dispatchEvent(new CustomEvent("camisas:update"));
  }, true);

  window.addEventListener("camisas:update", () => {
    document.querySelectorAll(".card-camisa.card-index[data-id]").forEach(sincronizar);
  });

  window.BookmarkInit = initBookmarks;
})();