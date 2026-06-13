"""Punto de entrada de la aplicación Flask.

Crea la app, configura la base de datos SQLite local, crea las tablas y el
usuario por defecto, y registra las rutas.

Ejecutar:
    python app.py
La app queda disponible en http://127.0.0.1:5000
"""

import os

from flask import Flask

from extensions import db
from routes import cargar_rutas
import methods


def crear_app():
    app = Flask(__name__)

    # Base de datos SQLite dentro de la carpeta instance/ (ignorada por git).
    os.makedirs(app.instance_path, exist_ok=True)
    db_por_defecto = "sqlite:///" + os.path.join(app.instance_path, "tareas.db")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
        "DATABASE_URL", db_por_defecto
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    with app.app_context():
        # Crea las tablas si no existen y asegura el usuario local por defecto.
        db.create_all()
        methods.get_or_create_default_user()

    cargar_rutas(app)
    return app


app = crear_app()


if __name__ == "__main__":
    puerto = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    app.run(host="0.0.0.0", port=puerto, debug=debug)
