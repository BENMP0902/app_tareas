"""Extensiones compartidas.

Se definen aquí (separadas de la app) para evitar importaciones circulares
entre `app.py`, `models.py`, `methods.py` y `routes.py`.
"""

from flask_sqlalchemy import SQLAlchemy

# Objeto central de SQLAlchemy. Se enlaza con la app en app.py mediante
# db.init_app(app). Todos los modelos heredan de db.Model.
db = SQLAlchemy()
