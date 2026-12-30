// db.js — Conexión del catálogo con Firebase (reemplaza a supabase.js)
// Usa "Firestore Lite": mucho más liviano que el SDK completo (el catálogo no necesita tiempo real).
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getFirestore, doc, getDoc, getDocs, collection, query, orderBy,
  writeBatch, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js";

const CFG = window.VRX_CONFIG;
const app = initializeApp(CFG.firebase);
const db = getFirestore(app);

const CACHE_MS = (CFG.cacheMinutos ?? 5) * 60 * 1000;

/* ---------- caché simple en localStorage ---------- */
function leerCache(clave) {
  try {
    const c = JSON.parse(localStorage.getItem(clave));
    if (c && Date.now() - c.t < CACHE_MS) return c.v;
  } catch (_) { }
  return null;
}
function guardarCache(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify({ t: Date.now(), v: valor })); } catch (_) { }
}

/* ---------- CATÁLOGO ---------- */
// 1 sola lectura: el documento "catalogo/indice" tiene el resumen de todas las camisas.
// El panel de administración lo actualiza cada vez que se crea/edita/elimina una camisa.
async function obtenerCatalogo({ forzar = false } = {}) {
  if (!forzar) {
    const c = leerCache("vrx_catalogo");
    if (c) return c;
  }

  let items = [];
  const indice = await getDoc(doc(db, "catalogo", "indice"));

  if (indice.exists() && Array.isArray(indice.data().items)) {
    items = indice.data().items;
  } else {
    // Respaldo: si aún no existe el índice, lee la colección completa
    const snap = await getDocs(query(collection(db, "camisas"), orderBy("created_at", "desc")));
    items = snap.docs.map(d => {
      const x = d.data();
      return {
        id: d.id, titulo: x.titulo, categoria: x.categoria,
        precio: x.precio, imagen: (x.imagenes || [])[0] || ""
      };
    });
  }

  guardarCache("vrx_catalogo", items);
  return items;
}

async function obtenerCamisa(id) {
  const clave = "vrx_camisa_" + id;
  const c = leerCache(clave);
  if (c) return c;

  const snap = await getDoc(doc(db, "camisas", id));
  if (!snap.exists()) return null;

  const x = snap.data();
  const camisa = {
    id: snap.id,
    titulo: x.titulo || "",
    categoria: x.categoria || "",
    descripcion: x.descripcion || "",
    precio: Number(x.precio || 0),
    imagenes: x.imagenes || [],
    tallas: x.tallas || [],
    colores: x.colores || []
  };
  guardarCache(clave, camisa);
  return camisa;
}

async function obtenerConfig() {
  const snap = await getDoc(doc(db, "config", "tienda"));
  return snap.exists() ? snap.data() : {};
}

/* ---------- PEDIDOS NORMALES ---------- */
// Se crea con estado "por_confirmar". El ID del documento es el token del enlace del correo.
async function crearPedidoPorConfirmar(datos) {
  const ref = doc(collection(db, "pedidos"));
  const batch = writeBatch(db);
  batch.set(ref, {
    nombre: datos.nombre,
    email: datos.email,
    direccion: datos.direccion,
    whatsapp: datos.whatsapp,
    metodo_pago: datos.metodo_pago,
    camisas: datos.camisas,
    total: datos.total,
    estado: "por_confirmar",
    created_at: serverTimestamp()
  });
  await batch.commit();
  return ref.id;
}

async function obtenerPedidoPorConfirmar(token) {
  try {
    const snap = await getDoc(doc(db, "pedidos", token));
    if (!snap.exists()) return null;
    const p = snap.data();
    return { id: snap.id, ...p, created_at_ms: p.created_at?.toMillis?.() ?? null };
  } catch (e) {
    // permission-denied = ya fue confirmado o el token no existe
    return null;
  }
}

async function confirmarPedido(token, numeroPedido) {
  await updateDoc(doc(db, "pedidos", token), {
    estado: "pendiente",
    numero_pedido: numeroPedido,
    confirmado_at: serverTimestamp()
  });
}

/* ---------- PEDIDOS PERSONALIZADOS ---------- */
// Límite de 1 pedido por correo cada 24 horas (las reglas de Firestore lo hacen obligatorio)
async function ultimoPedidoPersonalizado(email) {
  try {
    const snap = await getDoc(doc(db, "limites_personalizados", email));
    return snap.exists() ? snap.data().ultimo?.toDate?.() ?? null : null;
  } catch (_) {
    return null;
  }
}

async function crearPedidoPersonalizado(datos) {
  const ref = doc(collection(db, "pedidos_personalizados"));
  const batch = writeBatch(db);
  batch.set(ref, {
    nombre: datos.nombre,
    email: datos.email,
    mensaje: datos.mensaje,
    talla: datos.talla,
    imagen_url: datos.imagen_url,
    estado: "pendiente",
    created_at: serverTimestamp()
  });
  batch.set(doc(db, "limites_personalizados", datos.email), { ultimo: serverTimestamp() });
  await batch.commit();
  return ref.id;
}

/* ---------- SUBIR IMAGEN A CLOUDINARY ---------- */
async function subirImagenCloudinary(file, preset) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CFG.cloudinary.cloudName}/image/upload`, {
    method: "POST",
    body: fd
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || "No se pudo subir la imagen");
  return json.secure_url;
}

const api = {
  obtenerCatalogo, obtenerCamisa, obtenerConfig,
  crearPedidoPorConfirmar, obtenerPedidoPorConfirmar, confirmarPedido,
  ultimoPedidoPersonalizado, crearPedidoPersonalizado,
  subirImagenCloudinary
};

window.VRX_DB = api;
window.__resolverVrxDB(api);