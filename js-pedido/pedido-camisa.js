// pedido-camisa.js — Envío del pedido normal (reemplaza a pedido_camisa_supabase.js)
// Flujo: el pedido se guarda en Firestore como "por_confirmar" → se envía el correo con el enlace →
// al abrir el enlace (desde CUALQUIER dispositivo) el pedido pasa a "pendiente" y lo ve el administrador.
document.addEventListener("DOMContentLoaded", function () {
    const btn = document.getElementById("btnPedidoCarrito");
    if (!btn) return;

    const KEY = "camisas_seleccionadas";
    const MAX = window.VRX_CONFIG?.maxCamisasPedido || 10;
    const toast = Swal.mixin({ toast: true, position: "top-end", showConfirmButton: false, timer: 2200, timerProgressBar: true });
    const e = v => escapeHTML(v);

    function leerFormulario() {
        const val = id => (document.getElementById(id)?.value || "").trim();
        const datos = {
            nombre: val("pedidoNombre").slice(0, 100),
            email: val("pedidoEmail").toLowerCase().slice(0, 120),
            direccion: val("pedidoDireccion").slice(0, 300),
            whatsapp: val("pedidoWhatsapp").slice(0, 30),
            metodo_pago: document.getElementById("pedidoPago")?.value || "efectivo"
        };
        if (!datos.nombre || !datos.email || !datos.direccion || !datos.whatsapp) return { error: "Completa todos los datos del pedido" };
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.email)) return { error: "Ingresa un email válido" };
        if (!/^[0-9+\-\s()]{8,30}$/.test(datos.whatsapp)) return { error: "Ingresa un número de WhatsApp válido" };
        return { datos };
    }

    // Toma nombre y precio reales desde la base de datos (no confía en lo guardado en el navegador)
    async function prepararCamisas(db, carrito) {
        const resultado = [];
        for (const item of carrito) {
            const c = await db.obtenerCamisa(String(item.id));
            if (!c) throw new Error(`"${item.nombre}" ya no está disponible. Quítala del carrito.`);
            resultado.push({
                id: c.id,
                nombre: c.titulo,
                precio: c.precio,
                talla: String(item.talla || "").slice(0, 10),
                color: String(item.color || "").slice(0, 40),
                cantidad: Math.max(1, Math.min(MAX, Number(item.cantidad) || 1)),
                imagen: c.imagenes[0] || "",
                costo_extra: String(item.costo_extra || "").slice(0, 300)
            });
        }
        return resultado;
    }

    btn.addEventListener("click", async () => {
        let carrito = [];
        try { carrito = JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { }
        if (!carrito.length) return toast.fire({ icon: "info", title: "Selecciona al menos una camisa" });

        const { datos, error } = leerFormulario();
        if (error) return toast.fire({ icon: "warning", title: error });

        const unidades = carrito.reduce((s, i) => s + (Number(i.cantidad) || 1), 0);
        const totalVista = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

        const confirmacion = await Swal.fire({
            title: "Confirmar pedido",
            html: `
        <div style="text-align:left;font-size:14px;">
          <p><strong>${e(datos.nombre)}</strong></p>
          <p>📧 ${e(datos.email)}</p>
          <p>📱 ${e(datos.whatsapp)}</p>
          <p>📍 ${e(datos.direccion)}</p>
          <p>💰 Pago en efectivo</p>
          <hr style="margin:10px 0">
          <h5>Camisas (${unidades} unidades):</h5>
          <div style="max-height:200px;overflow-y:auto;margin-bottom:10px;">
            ${carrito.map(i => `<p style="margin:5px 0;">• ${e(i.nombre)} (${e(i.talla)}, ${e(i.color)}) x${Number(i.cantidad)}
              ${i.costo_extra ? `<br><small><em>Extra: ${e(i.costo_extra)}</em></small>` : ""}</p>`).join("")}
          </div>
          <p><strong>Total: $${formatoPrecio(totalVista)} USD</strong></p>
          <hr style="margin:10px 0">
          <p style="font-size:12px;color:#666;">Se enviará un correo de confirmación a ${e(datos.email)}</p>
        </div>`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Enviar confirmación",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#CB2D2D",
            cancelButtonColor: "#6c757d",
            width: "500px"
        });
        if (!confirmacion.isConfirmed) return;

        Swal.fire({ title: "Preparando confirmación...", allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });

        try {
            const db = await window.vrxDB;
            const camisas = await prepararCamisas(db, carrito);
            const total = Number(camisas.reduce((s, i) => s + i.precio * i.cantidad, 0).toFixed(2));

            const pedido = { ...datos, camisas, total };
            const token = await db.crearPedidoPorConfirmar(pedido);
            const link = new URL(`confirmar-pedido.html?token=${encodeURIComponent(token)}`, location.href).href;

            const correo = await window.enviarCorreoConfirmacion({ ...pedido, token, link_confirmacion: link });
            if (!correo.success) throw new Error("No se pudo enviar el correo de confirmación. Revisa que tu correo esté bien escrito.");

            Swal.fire({
                icon: "success",
                title: "¡Correo enviado!",
                html: `
          <div style="text-align:left;font-size:14px;">
            <p>Enviamos un correo a <strong>${e(datos.email)}</strong> con el enlace para confirmar tu pedido.</p>
            <ol style="margin-left:20px;">
              <li>Revisa tu bandeja de entrada (y spam/correo no deseado)</li>
              <li>Haz clic en "Confirmar Pedido" dentro del correo</li>
              <li>Puedes abrirlo desde tu celular o cualquier dispositivo</li>
            </ol>
            <p style="margin-top:15px;font-size:12px;color:#666;">⚠️ El enlace vence en 24 horas.</p>
          </div>`,
                confirmButtonText: "Entendido",
                confirmButtonColor: "#CB2D2D",
                width: "600px"
            });

            localStorage.removeItem(KEY);
            window.dispatchEvent(new CustomEvent("camisas:update"));
            ["pedidoNombre", "pedidoEmail", "pedidoDireccion", "pedidoWhatsapp"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = "";
            });
            window.toggleCarrito?.(false);

        } catch (err) {
            console.error("Error en el pedido:", err);
            Swal.fire({
                icon: "error",
                title: "Error",
                html: `<p>No se pudo enviar el pedido. Intenta nuevamente.</p>
               <p style="color:#666;font-size:14px;">${e(err.message)}</p>`,
                confirmButtonText: "Aceptar",
                confirmButtonColor: "#CB2D2D"
            });
        }
    });
});