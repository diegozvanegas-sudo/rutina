// 🌿 Energía y hormonas (Dieta → Corte): qué ayuda a desinflamar, tener energía y cuidar las hormonas y el deseo mientras bajas.
// Textos generales para cualquier cuenta: nada de la medicación de nadie.
import { Box } from '@mui/material';
import { TAMANO } from '../tema';
import { TarjetaPlegable } from '../ui/TarjetaPlegable';
import { Desplegable } from '../ui/Desplegable';
import { Nota } from '../ui/Textos';

const TEMAS: [string, [string, string][]][] = [
  ['⭐ Lo que más ayuda', [
    ['Duerme 7-8 horas', 'es lo que más mueve la energía, el hambre, las hormonas y el deseo.'],
    ['Camina 10-15 minutos después de comer', 'gastas más sin cansarte para las pesas.'],
    ['Nada de alcohol mientras bajas', 'hincha, daña el sueño y baja el rendimiento sexual.'],
    ['No comas menos de lo que dice el plan', 'más déficit es menos energía, menos deseo y más riesgo de perder músculo.'],
  ]],
  ['💧 Desinflamar', [
    ['Agua', '2,5-3 litros al día, más si sudas mucho.'],
    ['Sal pareja', 'los cambios bruscos retienen agua. No la quites si haces deporte.'],
    ['Come despacio', 'y evita gaseosas y chicles si te hinchas.'],
    ['Pescado azul 2 veces por semana', 'sardina o salmón en lugar del pollo, y verduras de varios colores.'],
    ['Sin tés «detox» ni diuréticos', 'solo sacan agua, no grasa.'],
  ]],
  ['⚡ Energía', [
    ['Café', '1-2 tazas, antes de las 2 p. m.'],
    ['Carbohidratos cerca del entreno', 'es donde más rinden.'],
    ['Sol en la mañana', '10 minutos ayudan al sueño y al ánimo.'],
  ]],
  ['❤️ Hormonas y deseo', [
    ['No quites toda la grasa', 'las yemas, las almendras y el pescado cuentan.'],
    ['Un poco menos de deseo al final de un corte puede pasar', 'debería volver al comer en mantenimiento.'],
    ['Evita los «potenciadores» de testosterona y los quemadores', 'prometen mucho y prueban poco. La ashwagandha puede alterar la tiroides y chocar con medicamentos.'],
    ['Creatina, 3-5 g al día', 'ayuda a la fuerza. Puede subir 0,5-1 kg de agua en el músculo; no es grasa. Con problemas de riñón, consúltalo antes.'],
  ]],
];

export function Bienestar() {
  return (
    <TarjetaPlegable vista="dieta" clave="🌿 Energía y hormonas" titulo="🌿 Energía y hormonas" cerradaAlInicio>
      <Box data-t="bienestar">
        <Nota>Nada quema grasa más rápido que cumplir el plan. Esto ayuda a cumplirlo sintiéndote bien.</Nota>
        {TEMAS.map(([titulo, filas], i) => (
          <Desplegable key={titulo} titulo={titulo} abiertoAlInicio={i === 0}>
            <Box component="ul" sx={{ m: 0, pl: '20px', display: 'grid', gap: '6px', fontSize: TAMANO.media }}>
              {filas.map(([que, porque]) => <li key={que}><b>{que}:</b> {porque}</li>)}
            </Box>
          </Desplegable>
        ))}
        <Nota><b>Consulta a tu médico</b> si el cansancio, la hinchazón o la falta de deseo duran varias semanas: puede ser la tiroides u otra causa que la dieta no arregla.</Nota>
      </Box>
    </TarjetaPlegable>
  );
}
