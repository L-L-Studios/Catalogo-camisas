// enviar-correo.js — Correos con EmailJS (mismo servicio y plantilla que ya usabas)
(function () {
  const EMAILJS_USER_ID = "3OTktLhSaXJkgGTcX";
  const SERVICE_ID = "pedido_vrx_cliente";
  const TEMPLATE_ID = "template_x3ow6r4";

  let listo = null;
  function cargarEmailJS() {
    if (listo) return listo;
    listo = new Promise((resolve, reject) => {
      if (window.emailjs) { emailjs.init(EMAILJS_USER_ID); return resolve(); }
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js";
      s.onload = () => {
        if (!window.emailjs) return reject(new Error("EmailJS no disponible"));
        emailjs.init(EMAILJS_USER_ID);
        resolve();
      };
      s.onerror = () => reject(new Error("No se pudo cargar EmailJS"));
      document.head.appendChild(s);
    });
    return listo;
  }

  const e = v => escapeHTML(v);

  function productosHTML(camisas) {
    return camisas.map(item => `
      <div style="margin-bottom:15px;padding:15px;background:#f9f9f9;border-radius:8px;border-left:4px solid #CB2D2D;">
        <div style="font-weight:bold;color:#333;font-size:16px;">${e(item.nombre)}</div>
        <div style="color:#666;margin:8px 0;">
          <span style="display:inline-block;margin-right:10px;">📏 Talla: ${e(item.talla)}</span>
          <span style="display:inline-block;margin-right:10px;">🎨 Color: ${e(item.color)}</span>
          <span style="display:inline-block;">📦 Cantidad: ${Number(item.cantidad) || 1}</span>
        </div>
        ${item.costo_extra ? `<div style="color:#e65100;font-style:italic;margin-top:5px;">✏️ Extra: ${e(item.costo_extra)}</div>` : ""}
        <div style="text-align:right;font-weight:bold;color:#CB2D2D;font-size:16px;">
          $${formatoPrecio(item.precio * item.cantidad)} USD
        </div>
      </div>`).join("");
  }

  function parametros(pedido, extra) {
    const ahora = new Date();
    return {
      email: pedido.email,
      customer_name: pedido.nombre || "Cliente",
      customer_email: pedido.email || "No especificado",
      customer_phone: pedido.whatsapp || "No especificado",
      shipping_address: pedido.direccion || "No especificada",
      payment_method: pedido.metodo_pago === "efectivo" ? "Pago en Efectivo" : (pedido.metodo_pago || "Transferencia"),
      order_date: ahora.toLocaleDateString("es-SV", { timeZone: "America/El_Salvador" }),
      order_time: ahora.toLocaleTimeString("es-SV", { timeZone: "America/El_Salvador", hour: "2-digit", minute: "2-digit" }),
      order_items: productosHTML(pedido.camisas),
      order_total: `$${formatoPrecio(pedido.total)} USD`,
      whatsapp_number: pedido.whatsapp || "No disponible",
      whatsapp_contact: pedido.whatsapp ? `https://wa.me/${String(pedido.whatsapp).replace(/\D/g, "")}` : "#",
      year: String(ahora.getFullYear()),
      ...extra
    };
  }

  async function enviar(params) {
    try {
      await cargarEmailJS();
      const r = await emailjs.send(SERVICE_ID, TEMPLATE_ID, params);
      return { success: true, response: r };
    } catch (err) {
      console.error("Error enviando correo:", err);
      return { success: false, error: err?.text || err?.message || "Error al enviar correo" };
    }
  }

  // 1er correo: con el enlace para confirmar
  window.enviarCorreoConfirmacion = function (pedido) {
    return enviar(parametros(pedido, {
      order_id: pedido.token.substring(0, 10),
      confirmation_link: pedido.link_confirmacion
    }));
  };

  // 2do correo: pedido ya confirmado
  window.enviarCorreoPedidoConfirmado = function (pedido, numeroPedido) {
    return enviar(parametros(pedido, { order_id: numeroPedido, confirmation_link: "" }));
  };

  cargarEmailJS().catch(() => { });
})();