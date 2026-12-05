# TaskFlow — Gestor de Tareas Full-Stack en Tiempo Real

Aplicación web Full-Stack de gestión de tareas con autenticación real, persistencia en la nube, seguridad a nivel de fila (*Row Level Security*) y sincronización instantánea entre dispositivos mediante WebSockets.

🔗 **Demo en vivo:** [https://task-flow-khaki-psi.vercel.app/](task-flow-khaki-psi.vercel.app)

---

## Características Principales

- **Autenticación Completa:** Registro e inicio de sesión seguro con correo electrónico y contraseña mediante Supabase Auth (tokens JWT).
- **Operaciones CRUD en la Nube:** Creación, lectura, actualización de estado (completada/pendiente) y eliminación de tareas persistidas en PostgreSQL.
- **Seguridad Multiusuario (RLS):** Políticas de seguridad configuradas directamente en PostgreSQL (`auth.uid() = usuario_id`) que garantizan que cada usuario solo pueda leer y modificar sus propios registros.
- **Sincronización en Tiempo Real (WebSockets):** Suscripción activa a cambios de PostgreSQL (*Supabase Realtime*) para reflejar modificaciones al instante entre múltiples pestañas o dispositivos sin recargar la página.
- **Métricas y Filtros Dinámicos:** Contadores en vivo (total, pendientes, completadas) y filtrado instantáneo en el cliente.
- **Manejo Robusto de Estados:** Control de estados de carga individuales por fila, validación de formularios y manejo de errores de red.

---

## Stack Tecnológico

- **Frontend:** React 19, TypeScript, Vite, CSS3 (Diseño responsivo en tema oscuro).
- **Backend & Base de Datos (BaaS):** Supabase (PostgreSQL, Supabase Auth, Supabase Realtime).
- **Calidad de Código y Despliegue:** ESLint, Git/GitHub, Vercel.

---

## Arquitectura de la Base de Datos

El proyecto implementa una relación **Uno a Muchos (`1:N`)** entre la tabla de usuarios gestionada por Supabase (`auth.users`) y la tabla `tareas`:

```sql
CREATE TABLE tareas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  prioridad TEXT NOT NULL DEFAULT 'media',
  completada BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE tareas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios gestionan sus propias tareas"
ON tareas
FOR ALL
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

## Arquitectura del proyecto 

task-flow/
├── src/
│   ├── components/
│   │   ├── AuthForm.tsx    # Formulario unificado de Login y Registro
│   │   ├── TaskForm.tsx    # Creación de tareas (INSERT en PostgreSQL)
│   │   └── TaskList.tsx    # Renderizado, actualización (UPDATE) y borrado (DELETE)
│   ├── lib/
│   │   └── supabase.ts     # Inicialización y validación del cliente Supabase
│   ├── types/
│   │   └── task.ts         # Interfaces y tipos estrictos en TypeScript
│   ├── App.tsx             # Gestión de sesión, filtros y suscripción Realtime
│   ├── App.css             # Estilos globales y de componentes
│   └── main.tsx            # Punto de entrada de React
├── .env.example            # Plantilla de variables de entorno requeridas
└── package.json
