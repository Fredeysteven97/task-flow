import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { Prioridad, Tarea } from "../types/task";

interface TaskFormProps {
  usuarioId: string;
  onTareaCreada: (nuevaTarea: Tarea) => void;
}

export function TaskForm({ usuarioId, onTareaCreada }: TaskFormProps) {
  const [titulo, setTitulo] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("media");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!titulo.trim()) {
      setError("Escribe el título de la tarea antes de guardar.");
      return;
    }

    setGuardando(true);

    try {
      const { data, error: insertError } = await supabase
        .from("tareas")
        .insert({
          titulo: titulo.trim(),
          prioridad,
          usuario_id: usuarioId,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      if (data) {
        onTareaCreada(data as Tarea);
        setTitulo("");
        setPrioridad("media");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo guardar la tarea.";
      setError(msg);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="task-form-row">
        <input
          type="text"
          placeholder="¿Qué necesitas hacer hoy?"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          disabled={guardando}
        />

        <select
          value={prioridad}
          onChange={(e) => setPrioridad(e.target.value as Prioridad)}
          disabled={guardando}
        >
          <option value="baja">Prioridad Baja</option>
          <option value="media">Prioridad Media</option>
          <option value="alta">Prioridad Alta</option>
        </select>

        <button type="submit" className="btn-primary" disabled={guardando}>
          {guardando ? "Guardando..." : "Agregar"}
        </button>
      </div>

      {error && <p className="alert-error">{error}</p>}
    </form>
  );
}
