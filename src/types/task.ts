export type Prioridad = "baja" | "media" | "alta";

export interface Tarea {
  id: string;
  titulo: string;
  prioridad: Prioridad;
  completada: boolean;
  created_at: string;
  usuario_id: string;
}
