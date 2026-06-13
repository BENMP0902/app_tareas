# 🗂️ Agenda & To-Do

Aplicación web con **dos apartados**:

1. **📅 Calendario semanal (estilo agenda):** muestra tus eventos/actividades con su
   horario y duración. Puedes:
   - **Arrastrar** un evento para moverlo a otro horario o día (sin editar la hora).
   - **Estirar** su borde para cambiar la duración.
   - Hacer **clic** en él para **editar, duplicar o eliminar**.
   - **Seleccionar un hueco** para crear un evento nuevo.
2. **✅ To-Do list:** agrega tareas y marca su estado con un cuadro de color:
   **Pendiente**, **En proceso**, **Realizada** o **Cancelada**. Incluye filtros por estado.

Tema oscuro, sobrio y con colores vívidos, sin degradados.

## 🛠️ Tecnologías

- **Backend:** Python + Flask (API REST) + Flask-SQLAlchemy.
- **Base de datos:** SQLite (archivo local, sin servicios externos).
- **Frontend:** HTML + CSS + JavaScript (sin framework ni paso de build).
- **Calendario:** [FullCalendar](https://fullcalendar.io) v6, **incluido localmente**
  en `static/vendor/` (no depende de ningún CDN, funciona sin internet).

## 🚀 Cómo ejecutar

```bash
# 1. Crear y activar un entorno virtual
python3 -m venv venv
source venv/bin/activate        # En Windows: venv\Scripts\activate

# 2. Instalar dependencias
pip install -r requirements.txt

# 3. Iniciar la aplicación
python app.py
```

Abre **http://127.0.0.1:5000** en tu navegador.

La base de datos (`instance/tareas.db`) y el usuario local por defecto se crean solos
la primera vez. El puerto se puede cambiar con la variable de entorno `PORT`.

## 🗂️ Estructura

```
app_tareas/
├── app.py            # Punto de entrada: configura Flask, SQLite y registra rutas
├── extensions.py     # Instancia de SQLAlchemy (evita imports circulares)
├── models.py         # Modelos: Usuario, Evento, Tarea
├── methods.py        # Lógica de negocio (CRUD de eventos y tareas)
├── routes.py         # Sirve la página y expone la API REST
├── requirements.txt  # Dependencias
├── templates/
│   └── index.html    # Interfaz (una sola página con dos pestañas)
└── static/
    ├── css/styles.css
    ├── js/
    │   ├── api.js        # Cliente de la API + utilidades (toasts, fechas)
    │   ├── calendar.js   # Calendario: arrastrar, duplicar, eliminar, crear
    │   ├── todo.js       # To-do list: alta, estados, filtros
    │   └── app.js        # Pestañas e inicialización
    └── vendor/fullcalendar/   # FullCalendar (bundle + locale español)
```

## 🔌 API REST

Todas las respuestas son JSON. Las fechas usan ISO local (`YYYY-MM-DDTHH:MM:SS`).

### Eventos (calendario)

| Método | Ruta                            | Descripción                          |
|--------|---------------------------------|--------------------------------------|
| GET    | `/api/eventos`                  | Lista los eventos                    |
| POST   | `/api/eventos`                  | Crea un evento                       |
| GET    | `/api/eventos/<id>`             | Obtiene un evento                    |
| PUT    | `/api/eventos/<id>`             | Actualiza (mover, redimensionar…)    |
| DELETE | `/api/eventos/<id>`             | Elimina un evento                    |
| POST   | `/api/eventos/<id>/duplicar`    | Duplica un evento                    |

Cuerpo de un evento (POST/PUT):

```json
{
  "titulo": "Reunión de equipo",
  "descripcion": "Sala 3",
  "inicio": "2026-06-15T09:00:00",
  "fin": "2026-06-15T10:00:00",
  "color": "#3b82f6",
  "todo_el_dia": false
}
```

### Tareas (to-do)

| Método | Ruta                | Descripción                  |
|--------|---------------------|------------------------------|
| GET    | `/api/tareas`       | Lista las tareas             |
| POST   | `/api/tareas`       | Crea una tarea               |
| GET    | `/api/tareas/<id>`  | Obtiene una tarea            |
| PUT    | `/api/tareas/<id>`  | Actualiza (estado, texto…)   |
| DELETE | `/api/tareas/<id>`  | Elimina una tarea            |

Estados válidos: `pendiente`, `en_proceso`, `realizada`, `cancelada`.

## 👥 Cómo escalar a multiusuario

La app funciona hoy con **un único usuario local**, pero ya está preparada para crecer:

- Cada `Evento` y `Tarea` tiene una clave foránea `user_id`.
- Existe la tabla `usuarios` y el modelo `Usuario` (con hasheo de contraseña).
- Toda la lógica de `methods.py` recibe `user_id`.
- En `routes.py` hay **un solo punto** que decide quién es el usuario actual:
  la función `current_user_id()`. Hoy devuelve el usuario local; para habilitar
  login basta con leer ahí la identidad de una sesión o un JWT.

Pasos sugeridos para activar multiusuario: añadir `Flask-JWT-Extended`, crear las
rutas de registro/login (reutilizando `Usuario.set_password` / `check_password`) y
hacer que `current_user_id()` lea la identidad autenticada.

## 🔐 Nota de seguridad

Versiones anteriores de este repositorio incluían credenciales reales (contraseña de
Supabase y clave JWT) escritas en el código y, por tanto, **quedaron en el historial de
git**. Se recomienda **rotar/cambiar esas credenciales** en Supabase. Esta versión usa
SQLite local y no contiene secretos en el código.
