import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import type { Tarea } from "./types/task";
import { AuthForm } from "./components/AuthForm";
import { TaskForm } from "./components/TaskForm";
import { TaskList } from "./components/TaskList";
import "./App.css";

type Filtro = "todas" | "pendientes" | "completadas";

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [cargandoTareas, setCargandoTareas] = useState(false);
  const [errorTareas, setErrorTareas] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");

  // 1. Verificar sesión inicial y suscribirse a cambios (login / logout)
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setCargandoSesion(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        setTareas([]);
        setErrorTareas("");
        setCargandoTareas(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Cargar tareas desde PostgreSQL y suscribirse a cambios en TIEMPO REAL
  useEffect(() => {
    if (!session) return;

    let cancelada = false;
    const cargarTareas = async () => {
      setCargandoTareas(true);
      setErrorTareas("");

      try {
        const { data, error } = await supabase
          .from("tareas")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (!cancelada) setTareas((data as Tarea[]) || []);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "No se pudieron cargar tus tareas.";
        if (!cancelada) setErrorTareas(msg);
      } finally {
        if (!cancelada) setCargandoTareas(false);
      }
    };

    cargarTareas();

    // Canal de Supabase Realtime (WebSockets)
    const canalTareas = supabase
      .channel("tareas-en-tiempo-real")
      .on(
        "postgres_changes",
        {
          event: "*", // Escucha INSERT, UPDATE y DELETE
          schema: "public",
          table: "tareas",
        },
        (payload) => {
          if (cancelada) return;

          if (payload.eventType === "INSERT") {
            const nuevaTarea = payload.new as Tarea;
            setTareas((prev) => {
              // Evitar duplicados si esta misma pestaña ya la agregó
              if (prev.some((t) => t.id === nuevaTarea.id)) return prev;
              return [nuevaTarea, ...prev];
            });
          }

          if (payload.eventType === "UPDATE") {
            const tareaActualizada = payload.new as Tarea;
            setTareas((prev) =>
              prev.map((t) =>
                t.id === tareaActualizada.id ? tareaActualizada : t,
              ),
            );
          }

          if (payload.eventType === "DELETE") {
            const idEliminado = payload.old.id as string;
            setTareas((prev) => prev.filter((t) => t.id !== idEliminado));
          }
        },
      )
      .subscribe();

    // Limpieza obligatoria: cerrar el canal al desmontar o cerrar sesión
    return () => {
      cancelada = true;
      supabase.removeChannel(canalTareas);
    };
  }, [session]);

  const handleCerrarSesion = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setErrorTareas(error.message);
  };

  // Estado derivado: métricas y lista filtrada
  const totalTareas = tareas.length;
  const completadasCount = tareas.filter((t) => t.completada).length;
  const pendientesCount = totalTareas - completadasCount;

  const tareasFiltradas = tareas.filter((tarea) => {
    if (filtro === "pendientes") return !tarea.completada;
    if (filtro === "completadas") return tarea.completada;
    return true;
  });

  if (cargandoSesion) {
    return (
      <div className="loading-screen">
        <p>Verificando sesión en TaskFlow...</p>
      </div>
    );
  }

  // Si NO hay sesión activa, renderizamos el formulario de autenticación
  if (!session) {
    return (
      <main className="app-container">
        <header className="app-header">
          <h1>TaskFlow</h1>
          <p className="subtitle">Gestor de tareas en la nube con Supabase</p>
        </header>
        <AuthForm />
      </main>
    );
  }

  // Si HAY sesión activa, renderizamos el dashboard privado del usuario
  return (
    <main className="app-container">
      <header className="dashboard-header">
        <div>
          <h1>TaskFlow</h1>
          <p className="user-badge">{session.user.email}</p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleCerrarSesion}
        >
          Cerrar sesión
        </button>
      </header>

      <section className="stats-bar">
        <div className="stat-card">
          <span className="stat-number">{totalTareas}</span>
          <span className="stat-label">Total</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{pendientesCount}</span>
          <span className="stat-label">Pendientes</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{completadasCount}</span>
          <span className="stat-label">Completadas</span>
        </div>
      </section>

      <TaskForm
        usuarioId={session.user.id}
        onTareaCreada={(nueva) => setTareas((prev) => [nueva, ...prev])}
      />

      <div className="filter-bar">
        <button
          type="button"
          className={`filter-btn ${filtro === "todas" ? "active" : ""}`}
          onClick={() => setFiltro("todas")}
        >
          Todas ({totalTareas})
        </button>
        <button
          type="button"
          className={`filter-btn ${filtro === "pendientes" ? "active" : ""}`}
          onClick={() => setFiltro("pendientes")}
        >
          Pendientes ({pendientesCount})
        </button>
        <button
          type="button"
          className={`filter-btn ${filtro === "completadas" ? "active" : ""}`}
          onClick={() => setFiltro("completadas")}
        >
          Completadas ({completadasCount})
        </button>
      </div>

      {errorTareas && <p className="alert-error">{errorTareas}</p>}

      {cargandoTareas ? (
        <p className="loading-text">Cargando tus tareas desde PostgreSQL...</p>
      ) : (
        <TaskList
          tareas={tareasFiltradas}
          onTareaActualizada={(actualizada) =>
            setTareas((prev) =>
              prev.map((t) => (t.id === actualizada.id ? actualizada : t)),
            )
          }
          onTareaEliminada={(id) =>
            setTareas((prev) => prev.filter((t) => t.id !== id))
          }
        />
      )}
    </main>
  );
}

export default App;
