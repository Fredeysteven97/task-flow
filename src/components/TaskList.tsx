import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { Tarea } from "../types/task";

interface TaskListProps {
  tareas: Tarea[];
  onTareaActualizada: (tareaActualizada: Tarea) => void;
  onTareaEliminada: (id: string) => void;
}

export function TaskList({
  tareas,
  onTareaActualizada,
  onTareaEliminada,
}: TaskListProps) {
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleToggleCompletada = async (tarea: Tarea) => {
    setError("");
    setProcesandoId(tarea.id);

    try {
      const { data, error: updateError } = await supabase
        .from("tareas")
        .update({ completada: !tarea.completada })
        .eq("id", tarea.id)
        .select()
        .single();

      if (updateError) throw updateError;

      if (data) {
        onTareaActualizada(data as Tarea);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al actualizar la tarea.";
      setError(msg);
    } finally {
      setProcesandoId(null);
    }
  };

  const handleEliminar = async (id: string) => {
    setError("");
    setProcesandoId(id);

    try {
      const { error: deleteError } = await supabase
        .from("tareas")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;

      onTareaEliminada(id);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al eliminar la tarea.";
      setError(msg);
    } finally {
      setProcesandoId(null);
    }
  };

  if (tareas.length === 0) {
    return (
      <div className="empty-state">
        <p>No tienes tareas registradas aún. ¡Crea la primera arriba!</p>
      </div>
    );
  }

  return (
    <div className="task-list-wrapper">
      {error && <p className="alert-error">{error}</p>}

      <ul className="task-list">
        {tareas.map((tarea) => {
          const estaOcupada = procesandoId === tarea.id;

          return (
            <li
              key={tarea.id}
              className={`task-item ${tarea.completada ? "completed" : ""}`}
            >
              <label className="task-checkbox-label">
                <input
                  type="checkbox"
                  checked={tarea.completada}
                  onChange={() => handleToggleCompletada(tarea)}
                  disabled={estaOcupada}
                />
                <span className="task-title">{tarea.titulo}</span>
              </label>

              <div className="task-actions">
                <span className={`badge badge-${tarea.prioridad}`}>
                  {tarea.prioridad}
                </span>

                <button
                  type="button"
                  className="btn-delete"
                  onClick={() => handleEliminar(tarea.id)}
                  disabled={estaOcupada}
                  title="Eliminar tarea"
                >
                  {estaOcupada ? "..." : "Eliminar"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
