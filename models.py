"""Modelos de la base de datos.

La app funciona hoy con un único usuario local, pero el modelo ya incluye la
tabla `usuarios` y una clave foránea `user_id` en cada entidad para poder
escalar a multiusuario sin migraciones de estructura (ver README).

Dos entidades de dominio, separadas a propósito:
  - Evento: actividad agendada en el calendario (tiene horario y duración).
  - Tarea:  pendiente del to-do list (tiene estado, no horario).
"""

from datetime import datetime

from werkzeug.security import generate_password_hash, check_password_hash

from extensions import db


# Estados válidos para una tarea del to-do list.
ESTADOS_TAREA = ("pendiente", "en_proceso", "realizada", "cancelada")

# Color por defecto para un evento nuevo (azul).
COLOR_EVENTO_DEFAULT = "#3b82f6"


class Usuario(db.Model):
    """Dueño de los eventos y tareas.

    Mientras la app es de un solo usuario se usa un registro por defecto
    (ver methods.get_or_create_default_user).
    """

    __tablename__ = "usuarios"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)

    def set_password(self, password_plano):
        """Guarda la contraseña ya hasheada (nunca en texto plano)."""
        self.password = generate_password_hash(password_plano)

    def check_password(self, password_plano):
        return check_password_hash(self.password, password_plano)

    def save(self):
        db.session.add(self)
        db.session.commit()


class Evento(db.Model):
    """Actividad agendada: se dibuja en el calendario con su horario y duración."""

    __tablename__ = "eventos"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("usuarios.id"), nullable=False, index=True
    )
    titulo = db.Column(db.String(150), nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    inicio = db.Column(db.DateTime, nullable=False)
    fin = db.Column(db.DateTime, nullable=False)
    color = db.Column(db.String(20), default=COLOR_EVENTO_DEFAULT, nullable=False)
    todo_el_dia = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)

    def to_dict(self):
        """Devuelve el evento en el formato que consume FullCalendar."""
        return {
            "id": self.id,
            "title": self.titulo,
            "start": self.inicio.isoformat(),
            "end": self.fin.isoformat(),
            "color": self.color,
            "allDay": self.todo_el_dia,
            "extendedProps": {"descripcion": self.descripcion or ""},
        }

    def save(self):
        db.session.add(self)
        db.session.commit()

    def delete(self):
        db.session.delete(self)
        db.session.commit()


class Tarea(db.Model):
    """Pendiente del to-do list. Su estado controla el color del cuadro."""

    __tablename__ = "tareas"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("usuarios.id"), nullable=False, index=True
    )
    titulo = db.Column(db.String(150), nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    estado = db.Column(db.String(20), default="pendiente", nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)
    actualizado_at = db.Column(
        db.DateTime, default=datetime.now, onupdate=datetime.now
    )

    def to_dict(self):
        return {
            "id": self.id,
            "titulo": self.titulo,
            "descripcion": self.descripcion or "",
            "estado": self.estado,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def save(self):
        db.session.add(self)
        db.session.commit()

    def delete(self):
        db.session.delete(self)
        db.session.commit()
