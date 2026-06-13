/* Cliente de la API REST.
   Centraliza todas las llamadas fetch para que el resto del código no repita
   cabeceras ni manejo de errores. */

const API = {
  async _req(url, opciones = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...opciones,
    });
    if (!res.ok) {
      let mensaje = `Error ${res.status}`;
      try {
        const data = await res.json();
        if (data && data.error) mensaje = data.error;
      } catch (_) {
        /* respuesta sin cuerpo JSON */
      }
      throw new Error(mensaje);
    }
    if (res.status === 204) return null;
    return res.json();
  },

  // ---- Eventos (calendario) ----
  listarEventos() {
    return this._req("/api/eventos");
  },
  crearEvento(datos) {
    return this._req("/api/eventos", { method: "POST", body: JSON.stringify(datos) });
  },
  actualizarEvento(id, datos) {
    return this._req(`/api/eventos/${id}`, { method: "PUT", body: JSON.stringify(datos) });
  },
  duplicarEvento(id) {
    return this._req(`/api/eventos/${id}/duplicar`, { method: "POST" });
  },
  eliminarEvento(id) {
    return this._req(`/api/eventos/${id}`, { method: "DELETE" });
  },

  // ---- Tareas (to-do) ----
  listarTareas() {
    return this._req("/api/tareas");
  },
  crearTarea(datos) {
    return this._req("/api/tareas", { method: "POST", body: JSON.stringify(datos) });
  },
  actualizarTarea(id, datos) {
    return this._req(`/api/tareas/${id}`, { method: "PUT", body: JSON.stringify(datos) });
  },
  eliminarTarea(id) {
    return this._req(`/api/tareas/${id}`, { method: "DELETE" });
  },
};

/* Paleta de colores reutilizada por el calendario (eventos) y el modal. */
const PALETA = [
  { nombre: "Azul", valor: "#3b82f6" },
  { nombre: "Verde", valor: "#22c55e" },
  { nombre: "Ámbar", valor: "#f59e0b" },
  { nombre: "Rojo", valor: "#ef4444" },
  { nombre: "Morado", valor: "#a855f7" },
  { nombre: "Cian", valor: "#06b6d4" },
  { nombre: "Rosa", valor: "#ec4899" },
];

/* Notificación breve (toast) en la esquina inferior. */
function toast(mensaje, tipo = "ok") {
  const cont = document.getElementById("toasts");
  if (!cont) return;
  const el = document.createElement("div");
  el.className = `toast ${tipo}`;
  el.textContent = mensaje;
  cont.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 250);
  }, 2600);
}

/* Convierte un Date a ISO local "YYYY-MM-DDTHH:MM:SS" (sin zona horaria),
   que es el formato que entiende el backend. */
function aIsoLocal(fecha) {
  const p = (n) => String(n).padStart(2, "0");
  return (
    `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}` +
    `T${p(fecha.getHours())}:${p(fecha.getMinutes())}:${p(fecha.getSeconds())}`
  );
}
