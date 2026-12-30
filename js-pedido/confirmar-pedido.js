// confirmar-pedido.js — Confirma el pedido desde el enlace del correo (funciona en cualquier dispositivo)
document.addEventListener("DOMContentLoaded", async function () {
    const token = new URLSearchParams(location.search).get("token");
    const btn = document.getElementById("btnConfirmarPedido");
    const btnText = document.getElementById("btnText");
    const btnLoading = document.getElementById("btnLoading");
    const detalles = document.getElementById("detallesPedido");
    const info = document.getElementById("pedidoInfo");
    const exito = document.getElementById("successMessage");
    const errorBox = document.getElementById("errorMessage");
    const errorText = document.getElementById("errorText");
    const numeroEl = document.getElementById("numeroPedido");
    const e = v => escapeHTML(v);

    function mostrarError(msg) {
        info.style.display = "none";
        errorBox.style.display = "block";
        errorText.textContent = msg;
    }

    if (!token) return mostrarError("Enlace de confirmación no válido.");

    btn.disabled = true;
    btnText.textContent = "Cargando pedido...";

    const db = await window.vrxDB;
    const pedido = await db.obtenerPedidoPorConfirmar(token);

    if (!pedido) return mostrarError("Este pedido ya fue confirmado o el enlace no es válido.");
    if (pedido.created_at_ms && Date.now() - pedido.created_at_ms > 24 * 60 * 60 * 1000) {
        return mostrarError("El enlace de confirmación venció. Por favor, realiza un nuevo pedido.");
    }

    detalles.innerHTML = `
    <div class="pedido-item"><strong>Cliente:</strong><span>${e(pedido.nombre)}</span></div>
    <div class="pedido-item"><strong>Email:</strong><span>${e(pedido.email)}</span></div>
    <div class="pedido-item"><strong>WhatsApp:</strong><span>${e(pedido.whatsapp)}</span></div>
    <div class="pedido-item"><strong>Dirección:</strong><span>${e(pedido.direccion)}</span></div>
    <div class="pedido-item"><strong>Método de pago:</strong><span>Pago en efectivo</span></div>
    <hr style="margin:15px 0;">
    <h5>Productos:</h5>
    ${pedido.camisas.map(i => `
      <div class="pedido-item">
        <div>
          <strong>${e(i.nombre)}</strong><br>
          <small>Talla: ${e(i.talla)} | Color: ${e(i.color)} | Cantidad: ${Number(i.cantidad)}</small>
          ${i.costo_extra ? `<br><small><em>Extra: ${e(i.costo_extra)}</em></small>` : ""}
        </div>
        <div>$${formatoPrecio(i.precio * i.cantidad)}</div>
      </div>`).join("")}
    <hr style="margin:15px 0;">
    <div class="pedido-item" style="font-size:18px;font-weight:bold;">
      <strong>TOTAL:</strong><span>$${formatoPrecio(pedido.total)} USD</span>
    </div>`;

    btn.disabled = false;
    btnText.textContent = "Confirmar Pedido";

    btn.addEventListener("click", async () => {
        btn.disabled = true;
        btnText.textContent = "Confirmando...";
        btnLoading.style.display = "inline-block";

        try {
            const numero = "VRX-" + Date.now().toString(36).toUpperCase() + "-" + token.substring(0, 4).toUpperCase();
            await db.confirmarPedido(token, numero);
            await window.enviarCorreoPedidoConfirmado(pedido, numero); // si falla, el pedido igual queda guardado

            info.style.display = "none";
            exito.style.display = "block";
            numeroEl.textContent = `Número de pedido: ${numero}`;
        } catch (err) {
            console.error("Error confirmando pedido:", err);
            mostrarError("No se pudo confirmar el pedido. Puede que ya esté confirmado o que el enlace haya vencido.");
        }
    });
});