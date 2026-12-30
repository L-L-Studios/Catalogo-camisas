/* =====================================================
   producto-personalizado.js — Pedidos personalizados con Firebase + Cloudinary
   - Imagen de referencia en Cloudinary (el enlace ya no vence)
   - Límite de 1 pedido por correo cada 24 horas (obligatorio por las reglas de Firestore)
   - Horas guardadas por el servidor (sin desfases)
===================================================== */
document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const nameInput = form.querySelector('input[name="name"]');
  const emailInput = form.querySelector('input[name="email"]');
  const messageInput = form.querySelector('textarea[name="message"]');
  const honeypot = form.querySelector('input[name="_gotcha"]');
  const btnEnviar = document.getElementById("btn-enviar");
  const inputImg = document.getElementById("input-img");
  const previewImg = document.getElementById("preview-img");
  const imgBox = document.getElementById("img-box");
  const tallaInput = document.getElementById("talla-input");
  const tallaError = document.getElementById("talla-error");
  const tallaDisplay = document.getElementById("talla-seleccionada-display");
  const tallaText = document.getElementById("talla-seleccionada-text");
  const cambiarTallaBtn = document.getElementById("cambiar-talla");
  const imgError = imgBox.closest(".img-upload-contact")?.nextElementSibling;

  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  const LIMITE_MS = 24 * 60 * 60 * 1000;
  const regexNombre = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]{2,50}$/;
  const regexEmail = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  let imagen = null;
  let talla = "";
  const tocado = { name: false, email: false, message: false, image: false, talla: false };

  const fechaSV = d => d.toLocaleString("es-SV", {
    timeZone: "America/El_Salvador", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
  });
  const toast = (icon, title) => Swal.fire({ toast: true, position: "top-end", icon, title, showConfirmButton: false, timer: 3000, timerProgressBar: true });

  /* ---------- MENSAJES DE ERROR ---------- */
  function setError(campo, el, errEl, msg) {
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.classList.toggle("active", tocado[campo]);
    el?.classList.add("error");
    el?.classList.remove("valid");
  }
  function setValid(el, errEl) {
    if (errEl) { errEl.textContent = ""; errEl.classList.remove("active"); }
    el?.classList.remove("error");
    el?.classList.add("valid");
  }

  function validarNombre() {
    const v = nameInput.value.trim();
    if (!v) return setError("name", nameInput, nameInput.nextElementSibling, "El nombre es obligatorio"), false;
    if (!regexNombre.test(v)) return setError("name", nameInput, nameInput.nextElementSibling, "Nombre no válido (2-50 letras)"), false;
    return setValid(nameInput, nameInput.nextElementSibling), true;
  }
  function validarEmail() {
    const v = emailInput.value.trim();
    if (!v) return setError("email", emailInput, emailInput.nextElementSibling, "El correo es obligatorio"), false;
    if (!regexEmail.test(v)) return setError("email", emailInput, emailInput.nextElementSibling, "Correo electrónico no válido"), false;
    return setValid(emailInput, emailInput.nextElementSibling), true;
  }
  function validarMensaje() {
    const v = messageInput.value.trim();
    if (v.length < 10) return setError("message", messageInput, messageInput.nextElementSibling, "El mensaje debe tener al menos 10 caracteres"), false;
    if (v.length > 1000) return setError("message", messageInput, messageInput.nextElementSibling, "El mensaje es demasiado largo (máx. 1000 caracteres)"), false;
    return setValid(messageInput, messageInput.nextElementSibling), true;
  }
  function validarImagen() {
    if (!imagen) return setError("image", null, imgError, "La imagen de referencia es obligatoria"), false;
    return setValid(null, imgError), true;
  }
  function validarTalla() {
    if (!talla) {
      tallaError.textContent = "Por favor, selecciona una talla";
      tallaError.classList.toggle("active", tocado.talla);
      return false;
    }
    tallaError.textContent = "";
    tallaError.classList.remove("active");
    return true;
  }

  /* ---------- TALLAS ---------- */
  function seleccionarTalla(t) {
    talla = t;
    tallaInput.value = t;
    document.querySelectorAll("#tallas .talla").forEach(x => x.classList.toggle("seleccionada", x.dataset.talla === t));
    tallaText.textContent = t;
    tallaDisplay.classList.toggle("visible", !!t);
    tocado.talla = true;
    validarTalla();
  }
  document.getElementById("tallas")?.addEventListener("click", ev => {
    const el = ev.target.closest(".talla");
    if (el) seleccionarTalla(talla === el.dataset.talla ? "" : el.dataset.talla);
  });
  cambiarTallaBtn?.addEventListener("click", () => seleccionarTalla(""));

  /* ---------- IMAGEN ---------- */
  function resetImagen() {
    inputImg.value = "";
    imagen = null;
    previewImg.removeAttribute("src");
    previewImg.hidden = true;
    imgBox.classList.remove("has-img");
  }

  inputImg.addEventListener("change", () => {
    tocado.image = true;
    const file = inputImg.files[0];
    if (!file) { resetImagen(); return validarImagen(); }
    if (file.size > MAX_FILE_SIZE) { toast("error", "La imagen debe ser menor a 5MB"); resetImagen(); return validarImagen(); }
    if (!ALLOWED_TYPES.includes(file.type)) { toast("error", "Formato no válido. Usa JPG, PNG, WEBP o GIF"); resetImagen(); return validarImagen(); }

    imagen = file;
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.hidden = false;
    previewImg.style.cssText = "width:100%;height:auto;max-height:200px;object-fit:contain;border-radius:5px;display:block";
    previewImg.onload = () => URL.revokeObjectURL(url);
    imgBox.classList.add("has-img");
    validarImagen();
  });

  /* ---------- VALIDACIÓN EN TIEMPO REAL ---------- */
  [[nameInput, "name", validarNombre], [emailInput, "email", validarEmail], [messageInput, "message", validarMensaje]]
    .forEach(([el, campo, fn]) => {
      el.addEventListener("input", () => { tocado[campo] = true; fn(); });
      el.addEventListener("blur", () => { tocado[campo] = true; fn(); });
    });

  function limpiarEstados() {
    [nameInput, emailInput, messageInput].forEach(el => {
      el.classList.remove("valid", "error");
      const err = el.nextElementSibling;
      if (err) { err.textContent = ""; err.classList.remove("active"); }
    });
    if (imgError) { imgError.textContent = ""; imgError.classList.remove("active"); }
    tallaError.textContent = "";
    tallaError.classList.remove("active");
    Object.keys(tocado).forEach(k => { tocado[k] = false; });
  }

  function mostrarLimite(ultimo) {
    const siguiente = new Date(ultimo.getTime() + LIMITE_MS);
    const resta = Math.max(0, siguiente - Date.now());
    const h = Math.floor(resta / 3600000);
    const m = Math.floor((resta % 3600000) / 60000);
    Swal.fire({
      icon: "warning",
      title: "Límite de pedidos alcanzado",
      html: `
        <div style="text-align:left;">
          <p><strong>⚠️ Ya tienes un pedido reciente</strong></p>
          <p>Para evitar spam, solo se permite 1 pedido por correo cada 24 horas.</p>
          <hr>
          <p><strong>Último pedido:</strong> ${fechaSV(ultimo)}</p>
          <p><strong>Podrás enviar otro:</strong> ${fechaSV(siguiente)}</p>
          <p><strong>Tiempo restante:</strong> ${h}h ${m}m</p>
        </div>`,
      confirmButtonText: "Entendido",
      confirmButtonColor: "#3085d6",
      width: 500
    });
  }

  /* ---------- ENVIAR ---------- */
  form.addEventListener("submit", async ev => {
    ev.preventDefault();
    if (honeypot && honeypot.value) return; // bot

    Object.keys(tocado).forEach(k => { tocado[k] = true; });
    const ok = [validarNombre(), validarEmail(), validarMensaje(), validarImagen(), validarTalla()].every(Boolean);
    if (!ok) return toast("warning", "Por favor, completa todos los campos correctamente");

    const nombre = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const mensaje = messageInput.value.trim();

    btnEnviar.disabled = true;
    btnEnviar.textContent = "Verificando...";

    try {
      const db = await window.vrxDB;

      const ultimo = await db.ultimoPedidoPersonalizado(email);
      if (ultimo && Date.now() - ultimo.getTime() < LIMITE_MS) {
        mostrarLimite(ultimo);
        return;
      }

      btnEnviar.textContent = "Subiendo imagen...";
      const imagenUrl = await db.subirImagenCloudinary(imagen, window.VRX_CONFIG.cloudinary.presetPersonalizados);

      btnEnviar.textContent = "Guardando pedido...";
      let id;
      try {
        id = await db.crearPedidoPersonalizado({ nombre, email, mensaje, talla, imagen_url: imagenUrl });
      } catch (err) {
        // Las reglas rechazan el envío si ya hubo un pedido en las últimas 24 h
        if (err?.code === "permission-denied") {
          mostrarLimite(ultimo || new Date());
          return;
        }
        throw err;
      }

      Swal.fire({
        icon: "success",
        title: "¡Pedido Enviado con Éxito!",
        html: `
          <div style="text-align:left;">
            <p><strong>✓ Pedido registrado correctamente</strong></p>
            <p><strong>ID del pedido:</strong> ${escapeHTML(id.substring(0, 8))}</p>
            <p><strong>Nombre:</strong> ${escapeHTML(nombre)}</p>
            <p><strong>Correo:</strong> ${escapeHTML(email)}</p>
            <p><strong>Talla seleccionada:</strong> ${escapeHTML(talla)}</p>
            <p><strong>Hora de envío:</strong> ${fechaSV(new Date())}</p>
            <p><strong>Estado:</strong> Pendiente de revisión</p>
            <hr>
            <p style="font-size:.9em;color:#666;">Nos pondremos en contacto contigo en las próximas 24-48 horas.</p>
            <p style="font-size:.8em;color:#888;"><strong>Nota:</strong> Podrás enviar otro pedido después de 24 horas.</p>
          </div>`,
        confirmButtonText: "Entendido",
        confirmButtonColor: "#3085d6",
        width: 500
      });

      form.reset();
      resetImagen();
      seleccionarTalla("");
      limpiarEstados();

    } catch (err) {
      console.error("Error enviando pedido personalizado:", err);
      Swal.fire({
        icon: "error",
        title: "Error al Enviar",
        html: `<p>${escapeHTML(err.message || "Hubo un problema al procesar tu pedido.")}</p>
               <p style="font-size:.9em;color:#666;">Por favor, intenta de nuevo o escríbenos por WhatsApp.</p>`,
        confirmButtonText: "Reintentar"
      });
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.textContent = "Enviar";
    }
  });

  limpiarEstados();
});