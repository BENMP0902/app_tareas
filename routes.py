"""Rutas de la aplicación.

- `/` sirve la interfaz (una sola página con dos pestañas: Calendario y To-Do).
- `/api/...` expone una API REST en JSON para eventos y tareas.

Las funciones son finas: validan lo mínimo y delegan la lógica en methods.py.
"""

from flask import render_template, request, jsonify

import methods


def cargar_rutas(app):
    def current_user_id():
        """Único punto de acoplamiento con la identidad del usuario.

        Hoy devuelve el usuario local por defecto. Para escalar a multiusuario
        basta con leer aquí la identidad desde un JWT o la sesión.
        """
        return methods.get_or_create_default_user().id

    def body():
        """Cuerpo JSON de la petición (o dict vacío si no hay)."""
        return request.get_json(silent=True) or {}

    # ----------------------------------------------------------------- #
    # Interfaz
    # ----------------------------------------------------------------- #
    @app.route("/")
    def index():
        return render_template("index.html")

    # ----------------------------------------------------------------- #
    # API: Eventos (calendario)
    # ----------------------------------------------------------------- #
    @app.get("/api/eventos")
    def listar_eventos():
        desde = request.args.get("desde")
        hasta = request.args.get("hasta")
        eventos = methods.listar_eventos(
            current_user_id(),
            methods.parse_dt(desde) if desde else None,
            methods.parse_dt(hasta) if hasta else None,
        )
        return jsonify([e.to_dict() for e in eventos])

    @app.post("/api/eventos")
    def crear_evento():
        try:
            evento = methods.crear_evento(current_user_id(), body())
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        return jsonify(evento.to_dict()), 201

    @app.get("/api/eventos/<int:evento_id>")
    def obtener_evento(evento_id):
        evento = methods.obtener_evento(current_user_id(), evento_id)
        if evento is None:
            return jsonify({"error": "Evento no encontrado"}), 404
        return jsonify(evento.to_dict())

    @app.route("/api/eventos/<int:evento_id>", methods=["PUT", "PATCH"])
    def actualizar_evento(evento_id):
        try:
            evento = methods.actualizar_evento(current_user_id(), evento_id, body())
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        if evento is None:
            return jsonify({"error": "Evento no encontrado"}), 404
        return jsonify(evento.to_dict())

    @app.delete("/api/eventos/<int:evento_id>")
    def eliminar_evento(evento_id):
        if not methods.eliminar_evento(current_user_id(), evento_id):
            return jsonify({"error": "Evento no encontrado"}), 404
        return "", 204

    @app.post("/api/eventos/<int:evento_id>/duplicar")
    def duplicar_evento(evento_id):
        copia = methods.duplicar_evento(current_user_id(), evento_id)
        if copia is None:
            return jsonify({"error": "Evento no encontrado"}), 404
        return jsonify(copia.to_dict()), 201

    # ----------------------------------------------------------------- #
    # API: Tareas (to-do list)
    # ----------------------------------------------------------------- #
    @app.get("/api/tareas")
    def listar_tareas():
        estado = request.args.get("estado")
        tareas = methods.listar_tareas(current_user_id(), estado)
        return jsonify([t.to_dict() for t in tareas])

    @app.post("/api/tareas")
    def crear_tarea():
        try:
            tarea = methods.crear_tarea(current_user_id(), body())
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        return jsonify(tarea.to_dict()), 201

    @app.get("/api/tareas/<int:tarea_id>")
    def obtener_tarea(tarea_id):
        tarea = methods.obtener_tarea(current_user_id(), tarea_id)
        if tarea is None:
            return jsonify({"error": "Tarea no encontrada"}), 404
        return jsonify(tarea.to_dict())

    @app.route("/api/tareas/<int:tarea_id>", methods=["PUT", "PATCH"])
    def actualizar_tarea(tarea_id):
        try:
            tarea = methods.actualizar_tarea(current_user_id(), tarea_id, body())
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        if tarea is None:
            return jsonify({"error": "Tarea no encontrada"}), 404
        return jsonify(tarea.to_dict())

    @app.delete("/api/tareas/<int:tarea_id>")
    def eliminar_tarea(tarea_id):
        if not methods.eliminar_tarea(current_user_id(), tarea_id):
            return jsonify({"error": "Tarea no encontrada"}), 404
        return "", 204
