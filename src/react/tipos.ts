// Los tipos de los datos guardados (src/estado.js), por temas. Se agregan cuando se toca la pantalla que los usa,
// para ir reemplazando `Fin = any`. Lo opcional va con ?: hay datos viejos que no lo traen.

/** Una marca de «hecho» de un recordatorio o una tarea. fecha: 'AAAA-MM-DD' */
export type Hecho = { fecha: string };

/** ✅ Una tarea de recordatorios.lista (src/tareas.js) */
export type Tarea = {
  id: string;
  nombre: string;
  fecha?: string;
  nota?: string;
  importante?: boolean;
  haciendo?: boolean;
  /** id de una etiqueta propia; si ya no existe, la tarea va a Por hacer */
  etiqueta?: string;
  hechos: Hecho[];
};

/** 🏷️ Etiqueta propia de Tareas (recordatorios.etiquetasTareas) */
export type EtiquetaTarea = { id: string; nombre: string };

/** Para cuándo es una tarea (cuandoTarea) */
export type CuandoTarea = { tipo: 'sin-fecha' | 'vencida' | 'hoy' | 'manana' | 'despues'; texto: string; falta: number | null };

/** Una tarea en pantalla: i es su lugar en la lista; c si está abierta, h si ya está hecha */
export type FilaDeTarea = { x: Tarea; i: number; c?: CuandoTarea; h?: Hecho };
export type TareasPorEstado = { pendientes: FilaDeTarea[]; haciendo: FilaDeTarea[]; hechas: FilaDeTarea[]; propias: Record<string, FilaDeTarea[]> };
export type ResumenTareas = { pendientes: number; haciendo: number; vencidas: number; hoy: number; hechasSemana: number; hechas: number };
