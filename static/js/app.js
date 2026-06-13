/* Orquestador: inicializa los módulos y controla las pestañas. */

document.addEventListener("DOMContentLoaded", () => {
  Calendario.init();
  Todo.init();

  const tabs = document.querySelectorAll(".tab");
  const vistaCal = document.getElementById("vista-calendario");
  const vistaTodo = document.getElementById("vista-todo");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const destino = tab.dataset.tab;
      tabs.forEach((t) => t.classList.toggle("activo", t === tab));
      vistaCal.classList.toggle("activo", destino === "calendario");
      vistaTodo.classList.toggle("activo", destino === "todo");
      // FullCalendar debe recalcular su tamaño al volver a mostrarse.
      if (destino === "calendario") Calendario.onShow();
    });
  });
});
