"""Lógica de negocio.

Las rutas (routes.py) se mantienen finas: validan poco y delegan aquí. Toda
operación recibe `user_id` para que la app quede lista para multiusuario; hoy
ese id es siempre el del usuario local por defecto.
"""

import os
from datetime import datetime, timedelta

from extensions import db
from models import (
    Usuario,
    Evento,
    Tarea,
    ESTADOS_TAREA,
    COLOR_EVENTO_DEFAULT,
)

# Datos del usuario local que se usa mientras la app es de un solo usuario.
DEFAULT_USER_EMAIL = "local@local"
DEFAULT_USER_NAME = "Yo"


# --------------------------------------------------------------------------- #
# Utilidades
# --------------------------------------------------------------------------- #
def parse_dt(value):
    """Convierte una cadena ISO en datetime *naive* (hora local de pared).

    El frontend siempre envía la hora local sin zona ("2026-06-13T09:00").
    Si llegara con zona horaria se descarta para mantener todo coherente.
    """
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    texto = str(value).strip()
    if not texto:
        return None
    if texto.endswith("Z"):
        texto = texto[:-1]
    fecha = datetime.fromisoformat(texto)
    if fecha.tzinfo is not None:
        fecha = fecha.replace(tzinfo=None)
    return fecha


def get_or_create_default_user():
    """Devuelve el usuario local, creándolo la primera vez."""
    usuario = Usuario.query.filter_by(email=DEFAULT_USER_EMAIL).first()
    if usuario is None:
        usuario = Usuario(name=DEFAULT_USER_NAME, email=DEFAULT_USER_EMAIL)
        # Contraseña aleatoria de relleno: no se usa hasta habilitar login.
        usuario.set_password(os.urandom(16).hex())
        usuario.save()
    return usuario


# --------------------------------------------------------------------------- #
# Eventos (calendario)
# --------------------------------------------------------------------------- #
def listar_eventos(user_id, desde=None, hasta=None):
    consulta = Evento.query.filter_by(user_id=user_id)
    if desde is not None:
        consulta = consulta.filter(Evento.fin >= desde)
    if hasta is not None:
        consulta = consulta.filter(Evento.inicio <= hasta)
    return consulta.order_by(Evento.inicio).all()


def obtener_evento(user_id, evento_id):
    return Evento.query.filter_by(id=evento_id, user_id=user_id).first()


def crear_evento(user_id, datos):
    titulo = (datos.get("titulo") or "").strip()
    if not titulo:
        raise ValueError("El título es obligatorio.")

    inicio = parse_dt(datos.get("inicio"))
    if inicio is None:
        raise ValueError("La fecha y hora de inicio son obligatorias.")

    todo_el_dia = bool(datos.get("todo_el_dia", False))
    fin = parse_dt(datos.get("fin"))
    if fin is None or fin <= inicio:
        # Duración mínima razonable si no se indica un fin válido.
        fin = inicio + (timedelta(days=1) if todo_el_dia else timedelta(hours=1))

    evento = Evento(
        user_id=user_id,
        titulo=titulo,
        descripcion=(datos.get("descripcion") or "").strip() or None,
        inicio=inicio,
        fin=fin,
        color=datos.get("color") or COLOR_EVENTO_DEFAULT,
        todo_el_dia=todo_el_dia,
    )
    evento.save()
    return evento


def actualizar_evento(user_id, evento_id, datos):
    evento = obtener_evento(user_id, evento_id)
    if evento is None:
        return None

    if "titulo" in datos:
        titulo = (datos.get("titulo") or "").strip()
        if not titulo:
            raise ValueError("El título no puede quedar vacío.")
        evento.titulo = titulo
    if "descripcion" in datos:
        evento.descripcion = (datos.get("descripcion") or "").strip() or None
    if "inicio" in datos:
        nuevo_inicio = parse_dt(datos.get("inicio"))
        if nuevo_inicio is not None:
            evento.inicio = nuevo_inicio
    if "fin" in datos:
        nuevo_fin = parse_dt(datos.get("fin"))
        if nuevo_fin is not None:
            evento.fin = nuevo_fin
    if "color" in datos and datos.get("color"):
        evento.color = datos.get("color")
    if "todo_el_dia" in datos:
        evento.todo_el_dia = bool(datos.get("todo_el_dia"))

    # El fin nunca puede ser anterior o igual al inicio.
    if evento.fin is None or evento.fin <= evento.inicio:
        evento.fin = evento.inicio + timedelta(hours=1)

    evento.save()
    return evento


def duplicar_evento(user_id, evento_id):
    original = obtener_evento(user_id, evento_id)
    if original is None:
        return None
    copia = Evento(
        user_id=user_id,
        titulo=f"{original.titulo} (copia)",
        descripcion=original.descripcion,
        inicio=original.inicio,
        fin=original.fin,
        color=original.color,
        todo_el_dia=original.todo_el_dia,
    )
    copia.save()
    return copia


def eliminar_evento(user_id, evento_id):
    evento = obtener_evento(user_id, evento_id)
    if evento is None:
        return False
    evento.delete()
    return True


# --------------------------------------------------------------------------- #
# Tareas (to-do list)
# --------------------------------------------------------------------------- #
def listar_tareas(user_id, estado=None):
    consulta = Tarea.query.filter_by(user_id=user_id)
    if estado:
        consulta = consulta.filter_by(estado=estado)
    return consulta.order_by(Tarea.created_at.desc()).all()


def obtener_tarea(user_id, tarea_id):
    return Tarea.query.filter_by(id=tarea_id, user_id=user_id).first()


def crear_tarea(user_id, datos):
    titulo = (datos.get("titulo") or "").strip()
    if not titulo:
        raise ValueError("El título es obligatorio.")
    estado = datos.get("estado") or "pendiente"
    if estado not in ESTADOS_TAREA:
        raise ValueError("Estado no válido.")

    tarea = Tarea(
        user_id=user_id,
        titulo=titulo,
        descripcion=(datos.get("descripcion") or "").strip() or None,
        estado=estado,
    )
    tarea.save()
    return tarea


def actualizar_tarea(user_id, tarea_id, datos):
    tarea = obtener_tarea(user_id, tarea_id)
    if tarea is None:
        return None

    if "titulo" in datos:
        titulo = (datos.get("titulo") or "").strip()
        if not titulo:
            raise ValueError("El título no puede quedar vacío.")
        tarea.titulo = titulo
    if "descripcion" in datos:
        tarea.descripcion = (datos.get("descripcion") or "").strip() or None
    if "estado" in datos:
        estado = datos.get("estado")
        if estado not in ESTADOS_TAREA:
            raise ValueError("Estado no válido.")
        tarea.estado = estado

    tarea.save()
    return tarea


def eliminar_tarea(user_id, tarea_id):
    tarea = obtener_tarea(user_id, tarea_id)
    if tarea is None:
        return False
    tarea.delete()
    return True
