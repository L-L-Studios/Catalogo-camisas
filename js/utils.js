
// Evita que texto escrito por usuarios se ejecute como HTML (protección XSS)
window.escapeHTML = function (valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

// Solo permite colores tipo #abc / #aabbcc (para style="background:...")
window.colorSeguro = function (hex) {
    return /^#[0-9a-f]{3,8}$/i.test(hex || "") ? hex : "#cccccc";
};

// Devuelve la URL optimizada de Cloudinary (formato y calidad automáticos, ancho máximo).
// Si la imagen no es de Cloudinary (imágenes locales o viejas), la deja igual.
window.cldImg = function (url, ancho = 600) {
    if (!url) return "images/color.png";
    if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
    return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${ancho}/`);
};

// srcset para que cada dispositivo descargue solo el tamaño que necesita
window.cldSrcset = function (url, anchos = [400, 600, 900]) {
    if (!url || !url.includes("res.cloudinary.com")) return "";
    return anchos.map(a => `${cldImg(url, a)} ${a}w`).join(", ");
};

window.formatoPrecio = function (n) {
    return Number(n || 0).toFixed(2);
};