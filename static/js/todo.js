/* Módulo del to-do list.
   Expone window.Todo = { init }. */

window.Todo = (function () {
  const ESTADOS = [
    { id: "pendiente", label: "Pendiente" },
    { id: "en_proceso", label: "En proceso" },
    { id: "realizada", label: "Realizada" },
    { id: "cancelada", label: "Cancelada" },
  ];

  let tareas = [];
  let filtro = "todas";

  function cargar() {
    API.listarTareas()
      .then((datos) => {
        tareas = datos;
        render();
      })
      .catch((err) => toast(err.message, "error"));
  }

  function cambiarEstado(id, estado) {
    API.actualizarTarea(id, { estado })
      .then((t) => {
        const i = tareas.findIndex((x) => x.id === id);
        if (i !== -1) tareas[i] = t;
        render();
      })
      .catch((err) => toast(err.message, "error"));
  }

  function eliminar(id) {
    API.eliminarTarea(id)
      .then(() => {
        tareas = tareas.filter((x) => x.id !== id);
        render();
        toast("Tarea eliminada");
      })
      .catch((err) => toast(err.message, "error"));
  }

  function crearCard(t) {
    const card = document.createElement("article");
    card.className = "tarea";
    card.dataset.estado = t.estado;

    const info = document.createElement("div");
    const titulo = document.createElement("div");
    titulo.className = "tarea-titulo";
    titulo.textContent = t.titulo;
    info.appendChild(titulo);
    if (t.descripcion) {
      const desc = document.createElement("div");
      desc.className = "tarea-desc";
      desc.textContent = t.descripcion;
      info.appendChild(desc);
    }
    card.appendChild(info);

    const pie = document.createElement("div");
    pie.className = "tarea-pie";

    // Control de estado: botones segmentados con color por estado.
    const control = document.createElement("div");
    control.className = "estado-control";
    ESTADOS.forEach((e) => {
      const b = document.createElement("button");
      b.className = "estado-btn" + (e.id === t.estado ? " activo" : "");
      b.dataset.estado = e.id;
      b.textContent = e.label;
      b.title = `Marcar como "${e.label}"`;
      b.addEventListener("click", () => {
        if (e.id !== t.estado) cambiarEstado(t.id, e.id);
      });
      control.appendChild(b);
    });
    pie.appendChild(control);

    const borrar = document.createElement("button");
    borrar.className = "btn-icono";
    borrar.textContent = "🗑️";
    borrar.title = "Eliminar tarea";
    borrar.addEventListener("click", () => eliminar(t.id));
    pie.appendChild(borrar);

    card.appendChild(pie);
    return card;
  }

  function pintarFiltros(conteos) {
    const cont = document.getElementById("filtros-tarea");
    cont.innerHTML = "";
    const opciones = [{ id: "todas", label: "Todas" }, ...ESTADOS];
    opciones.forEach((o) => {
      const chip = document.createElement("button");
      chip.className = "chip" + (o.id === filtro ? " activo" : "");
      chip.textContent = o.label;
      const n = document.createElement("span");
      n.className = "conteo";
      n.textContent = o.id === "todas" ? tareas.length : conteos[o.id] || 0;
      chip.appendChild(n);
      chip.addEventListener("click", () => {
        filtro = o.id;
        render();
      });
      cont.appendChild(chip);
    });
  }

  function render() {
    const conteos = {};
    tareas.forEach((t) => {
      conteos[t.estado] = (conteos[t.estado] || 0) + 1;
    });
    pintarFiltros(conteos);

    const lista = document.getElementById("lista-tareas");
    lista.innerHTML = "";
    const visibles =
      filtro === "todas" ? tareas : tareas.filter((t) => t.estado === filtro);
    visibles.forEach((t) => lista.appendChild(crearCard(t)));

    document
      .getElementById("todo-vacio")
      .classList.toggle("oculto", visibles.length > 0);
  }

  function init() {
    document.getElementById("form-tarea").addEventListener("submit", (e) => {
      e.preventDefault();
      const titulo = document.getElementById("t-titulo").value.trim();
      if (!titulo) {
        toast("Escribe un título", "error");
        return;
      }
      API.crearTarea({
        titulo,
        descripcion: document.getElementById("t-desc").value.trim(),
        estado: document.getElementById("t-estado").value,
      })
        .then((t) => {
          tareas.unshift(t);
          render();
          e.target.reset();
          document.getElementById("t-titulo").focus();
          toast("Tarea agregada");
        })
        .catch((err) => toast(err.message, "error"));
    });

    cargar();
  }

  return { init };
})();
