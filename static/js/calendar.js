/* Módulo del calendario (FullCalendar).
   Expone window.Calendario = { init, onShow }. */

window.Calendario = (function () {
  let calendar;            // instancia de FullCalendar
  let colorSel = PALETA[0].valor; // color elegido en el modal
  let eventoActivo = null; // evento sobre el que se abrió el menú contextual

  // -------------------------------------------------------------- //
  // Carga de eventos desde la API
  // -------------------------------------------------------------- //
  function cargarEventos(info, exito, fallo) {
    API.listarEventos()
      .then(exito)
      .catch((err) => {
        toast(err.message, "error");
        fallo(err);
      });
  }

  // -------------------------------------------------------------- //
  // Modal de evento (crear / editar)
  // -------------------------------------------------------------- //
  function pintarSwatches() {
    const cont = document.getElementById("ev-colores");
    cont.innerHTML = "";
    PALETA.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (c.valor === colorSel ? " sel" : "");
      b.style.background = c.valor;
      b.style.color = c.valor; /* para el anillo de selección */
      b.title = c.nombre;
      b.addEventListener("click", () => {
        colorSel = c.valor;
        pintarSwatches();
      });
      cont.appendChild(b);
    });
  }

  function rellenarFecha(id, fecha) {
    document.getElementById(id).value = aIsoLocal(fecha).slice(0, 16);
  }

  function abrirModal({ titulo, evento = null, inicio, fin, allDay = false }) {
    document.getElementById("modal-titulo").textContent = titulo;
    document.getElementById("ev-id").value = evento ? evento.id : "";
    document.getElementById("ev-titulo").value = evento ? evento.title : "";
    document.getElementById("ev-desc").value = evento
      ? evento.extendedProps.descripcion || ""
      : "";
    document.getElementById("ev-allday").checked = evento ? !!evento.allDay : allDay;
    rellenarFecha("ev-inicio", inicio);
    rellenarFecha("ev-fin", fin);
    colorSel = evento && evento.backgroundColor ? evento.backgroundColor : PALETA[0].valor;
    pintarSwatches();
    document.getElementById("modal-evento").classList.remove("oculto");
    document.getElementById("ev-titulo").focus();
  }

  function cerrarModal() {
    document.getElementById("modal-evento").classList.add("oculto");
  }

  function guardarEvento(e) {
    e.preventDefault();
    const id = document.getElementById("ev-id").value;
    const datos = {
      titulo: document.getElementById("ev-titulo").value.trim(),
      descripcion: document.getElementById("ev-desc").value.trim(),
      inicio: document.getElementById("ev-inicio").value,
      fin: document.getElementById("ev-fin").value,
      todo_el_dia: document.getElementById("ev-allday").checked,
      color: colorSel,
    };
    if (!datos.titulo) {
      toast("El título es obligatorio", "error");
      return;
    }
    const peticion = id ? API.actualizarEvento(id, datos) : API.crearEvento(datos);
    peticion
      .then(() => {
        calendar.refetchEvents();
        cerrarModal();
        toast(id ? "Evento actualizado" : "Evento creado");
      })
      .catch((err) => toast(err.message, "error"));
  }

  // -------------------------------------------------------------- //
  // Menú contextual (editar / duplicar / eliminar con un clic)
  // -------------------------------------------------------------- //
  function mostrarMenu(jsEvent, evento) {
    eventoActivo = evento;
    const menu = document.getElementById("menu-evento");
    menu.classList.remove("oculto");
    // Posiciona junto al cursor, sin salirse de la pantalla.
    const ancho = menu.offsetWidth;
    const alto = menu.offsetHeight;
    let x = jsEvent.clientX;
    let y = jsEvent.clientY;
    if (x + ancho > window.innerWidth - 8) x = window.innerWidth - ancho - 8;
    if (y + alto > window.innerHeight - 8) y = window.innerHeight - alto - 8;
    menu.style.left = `${Math.max(8, x)}px`;
    menu.style.top = `${Math.max(8, y)}px`;
  }

  function ocultarMenu() {
    document.getElementById("menu-evento").classList.add("oculto");
    eventoActivo = null;
  }

  function accionMenu(accion) {
    if (!eventoActivo) return;
    const ev = eventoActivo;

    if (accion === "editar") {
      abrirModal({
        titulo: "Editar evento",
        evento: ev,
        inicio: ev.start,
        fin: ev.end || new Date(ev.start.getTime() + 3600000),
      });
    } else if (accion === "duplicar") {
      API.duplicarEvento(ev.id)
        .then(() => {
          calendar.refetchEvents();
          toast("Evento duplicado");
        })
        .catch((err) => toast(err.message, "error"));
    } else if (accion === "eliminar") {
      API.eliminarEvento(ev.id)
        .then(() => {
          ev.remove();
          toast("Evento eliminado");
        })
        .catch((err) => toast(err.message, "error"));
    }
    ocultarMenu();
  }

  // -------------------------------------------------------------- //
  // Mover / redimensionar (arrastre): persiste el nuevo horario
  // -------------------------------------------------------------- //
  function onEventoCambiado(info) {
    const ev = info.event;
    const fin = ev.end || new Date(ev.start.getTime() + 3600000);
    API.actualizarEvento(ev.id, {
      inicio: aIsoLocal(ev.start),
      fin: aIsoLocal(fin),
      todo_el_dia: ev.allDay,
    })
      .then(() => toast("Horario actualizado"))
      .catch((err) => {
        toast(err.message, "error");
        info.revert();
      });
  }

  // -------------------------------------------------------------- //
  // Inicialización
  // -------------------------------------------------------------- //
  function init() {
    const el = document.getElementById("calendar");
    calendar = new FullCalendar.Calendar(el, {
      locale: "es",
      firstDay: 1,
      initialView: "timeGridWeek",
      height: "100%",
      expandRows: true,
      nowIndicator: true,
      scrollTime: "07:00:00",
      slotMinTime: "00:00:00",
      slotMaxTime: "24:00:00",
      allDayText: "Todo el día",
      headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "timeGridWeek,timeGridDay,dayGridMonth,listWeek",
      },
      buttonText: {
        today: "Hoy",
        week: "Semana",
        day: "Día",
        month: "Mes",
        list: "Agenda",
      },
      // Interacción
      editable: true,            // arrastrar para mover
      eventDurationEditable: true,
      eventResizableFromStart: true, // estirar para cambiar duración
      selectable: true,          // seleccionar hueco para crear
      selectMirror: true,
      dayMaxEvents: true,
      events: cargarEventos,
      select: (info) => {
        abrirModal({
          titulo: "Nuevo evento",
          inicio: info.start,
          fin: info.end,
          allDay: info.allDay,
        });
        calendar.unselect();
      },
      eventClick: (info) => {
        info.jsEvent.preventDefault();
        // Evita que este mismo clic burbujee al document y cierre el menú.
        info.jsEvent.stopPropagation();
        mostrarMenu(info.jsEvent, info.event);
      },
      eventDrop: onEventoCambiado,
      eventResize: onEventoCambiado,
    });
    calendar.render();

    // Modal
    pintarSwatches();
    document.getElementById("form-evento").addEventListener("submit", guardarEvento);
    document
      .querySelectorAll("#modal-evento [data-cerrar]")
      .forEach((b) => b.addEventListener("click", cerrarModal));

    // Botón "Nuevo evento": arranca en la próxima hora en punto.
    document.getElementById("btn-nuevo-evento").addEventListener("click", () => {
      const inicio = new Date();
      inicio.setMinutes(0, 0, 0);
      inicio.setHours(inicio.getHours() + 1);
      const fin = new Date(inicio.getTime() + 3600000);
      abrirModal({ titulo: "Nuevo evento", inicio, fin });
    });

    // Menú contextual
    document.querySelectorAll("#menu-evento button").forEach((b) => {
      b.addEventListener("click", () => accionMenu(b.dataset.accion));
    });
    document.addEventListener("click", (e) => {
      const menu = document.getElementById("menu-evento");
      if (!menu.classList.contains("oculto") && !menu.contains(e.target)) {
        // No cerrar por el mismo clic que abrió el menú (lo gestiona FullCalendar antes).
        ocultarMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ocultarMenu();
        cerrarModal();
      }
    });
    window.addEventListener("scroll", ocultarMenu, true);
  }

  // Se llama al mostrar la pestaña: FullCalendar necesita recalcular tamaño
  // si se renderizó mientras estaba oculto.
  function onShow() {
    if (calendar) calendar.updateSize();
  }

  return { init, onShow };
})();
