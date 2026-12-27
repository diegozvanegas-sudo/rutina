// Tema de Material UI con los colores y las medidas de la app (los mismos de :root en armazon/estilosArmazon.ts):
// oscuro, compacto y con botones cómodos para el dedo. Todas las pantallas de React salen de aquí
import { createTheme } from '@mui/material/styles';
import { temaClaro } from '../apariencia.js';

// Los valores de siempre (los de :root, ahora en armazon/estilosArmazon.ts)
const OSCURO = {
  bg: '#101418', surface: '#181e24', surface2: '#212932', line: '#2c3640',
  ink: '#e9eef2', muted: '#93a1ad',
  brand: '#3dd68c', brandInk: '#062b18', brandSoft: '#173a2a',
  amarillo: '#f5c542', verde: '#3dd68c', azul: '#5aa9ff', rojo: '#ff6b6b',
  // Texto sobre amarillo (botón que cuenta) y el rosa de los módulos creativos de Plan B, con su texto encima
  amarilloInk: '#2b2100', rosa: '#f472b6', rosaInk: '#2a0a1a',
  // Colores de las billeteras en los iconos de los métodos de pago (ui/IconoMetodo.tsx)
  nequi: '#d6006f', nequiInk: '#ffffff', daviplata: '#e3262f',
  // Fondos oscuros de las etiquetas amarilla (Bajo, aviso) y azul (Alto)
  amarilloFondo: '#3a2d10', azulFondo: '#1f2a3d',
  // Etiqueta y texto de lo vencido (Recordatorios)
  // Fondo del aviso "Estás viendo la app como …" (Administrar → Ver como)
  verComoFondo: '#13263d',
  rojoFondo: '#4a1d1d', rojoSuave: '#ffb3b3', peligroInk: '#ffd0d0',
  // 📚 Libros: el dorado de la lectura del día, la afirmación y la caja de nota
  dorado: '#e0a84a', doradoSuave: '#f3d9a4', notaFondo: '#1d2733', notaBorde: '#2f4257',
  // 📈 Gráficos: series (ingresos, gastos, otra) y la rampa de la constancia, de menos a más (los de ui/Graficos.tsx)
  serie1: '#3987e5', serie2: '#d95926', serie3: '#2fa37a', rampa1: '#184f95', rampa2: '#256abf', rampa3: '#3987e5', rampa4: '#86b6ef',
  // 🌅 Mañana: "ya puedes desayunar" (verde claro sobre verde oscuro)
  brandClaro: '#a9f0c9',
  // 🗺️ Lugares: relleno de lo visitado (menos a más) y de lo que quiero visitar
  mapaVisto1: 'rgba(61, 214, 140, .5)', mapaVisto2: 'rgba(61, 214, 140, .75)', mapaQuiero: 'rgba(245, 197, 66, .16)',
  // Gym: etiqueta Top y Back-off, fila "sube peso" y el texto sobre azul
  topFondo: '#3d2a12', topInk: '#ffc27a', backoffInk: '#9cc3ff', subeFondo: '#12233a', azulInk: '#04162b',
  // 👥 Clientes: colores de las fases del ciclo (colorFase: 0 azul, 1 brand, 2 morado = descarga, 3 amarillo)
  faseAzul: '#3b82f6', faseMorado: '#a78bfa',
  // 🔻 Semana de descarga (Gym): fondo y texto morados, como la descarga del ciclo
  moradoFondo: '#2a2340', moradoInk: '#c4b5fd',
  // Presentación de la pantalla de entrar: el azul de los entrenadores, sus fondos suaves, el brillo detrás del titular,
  // el reloj de la muestra del Gym, los avatares, el cierre en degradado con su botón claro y las sombras
  prAzul: '#60a5fa', prAzulSuave: 'rgba(96, 165, 250, .15)', prAzulTenue: 'rgba(96, 165, 250, .35)', prVerdeSuave: 'rgba(61, 214, 140, .14)',
  prBrilloVerde: 'rgba(61, 214, 140, .2)', prBrilloAzul: 'rgba(96, 165, 250, .16)', prVerdeLeve: 'rgba(61, 214, 140, .08)', prBordeVerde: 'rgba(61, 214, 140, .12)',
  prReloj: '#0b2a1c', prAvatarA: '#1e3a5f', prAvatarB: '#164e3b', prFinalA: '#12503a', prFinalB: '#1e3a5f',
  prClaro: '#ffffff', prClaroInk: '#0b1f17', prClaroTexto: 'rgba(255, 255, 255, .82)', prBordeClaro: 'rgba(255, 255, 255, .08)',
  // 🎓 Figuras de los cursos (dibujo): siempre sobre papel claro, como un dibujo a lápiz; los valores van del más claro al más oscuro
  figPapel: '#f3efe6', figGrafito: '#2b2925', figGuia: '#9a958b', figAcento: '#c8463d',
  figV1: '#e4dfd3', figV2: '#bdb7ab', figV3: '#8f8a80', figV4: '#5c5852', figV5: '#2b2925',
  // Armazón: el velo y la sombra del menú abierto, la sombra del aviso y el
  // fondo del cronómetro flotante
  velo: 'rgba(0, 0, 0, .5)', sombraAviso: 'rgba(0, 0, 0, .4)', flotanteFondo: '#0b2a1c',
  // 🫧 Vidrio de los menús (armazon/): el fondo translúcido, su borde y su brillo, y la burbuja de la opción abierta (Lente.tsx)
  vidrio: 'rgba(24, 30, 36, .82)', vidrioBorde: 'rgba(255, 255, 255, .14)', vidrioBrillo: 'rgba(255, 255, 255, .22)', vidrioSombra: 'rgba(0, 0, 0, .35)',
  lente: 'rgba(61, 214, 140, .12)', lenteBorde: 'rgba(61, 214, 140, .32)',
  // 📄 Papel: la vista del PDF de Ventas y el PDF del plan al imprimir (siempre blanco con tinta oscura)
  papelFondo: '#fff', papelTinta: '#111', papelTitulo: '#0d6b45', papelLinea: '#ddd', papelLineaImpresa: '#ccc', papelCabeza: '#f1f5f3', papelGris: '#555',
  // 📈 Gráficos (ui/Graficos.tsx): la línea de base, la zona al pasar encima y la pista de las barras horizontales al pasar encima
  graficoBase: '#3a4652', graficoZona: 'rgba(255, 255, 255, .06)', graficoPista: '#26303a',
  // 🏋️ Figuras de los ejercicios (figuras.js): los objetos (banco, barra), el brazo y la pierna lejanos
  fgObjeto: '#4a5866', fgLejos: '#6f7d89', fgPierna: '#a9b4be', fgPiernaLejos: '#4f5b66',
  prSombra: 'rgba(0, 0, 0, .35)', prSombraFuerte: 'rgba(0, 0, 0, .45)', prBrilloInterno: 'rgba(255, 255, 255, .04)',
  // El gris del botón secundario al pasar encima
  hover: '#2a3440',
  radio: 14,
};
// ☀️ Tema claro (Ajustes → 🎨 Cómo se ve): los mismos nombres con colores para fondo blanco. Lo que no está aquí queda igual
// Los colores de texto (brand, amarillo, azul, rojo…) llegan a 4,5 de contraste sobre todos los fondos: tests/contraste.test.mjs
// (el papel, las figuras de los cursos y la presentación de entrar ya son de colores propios)
const CLARO: Partial<typeof OSCURO> = {
  bg: '#f4f6f8', surface: '#ffffff', surface2: '#e9edf1', line: '#d3dae1',
  ink: '#141a20', muted: '#5b6873',
  brand: '#117746', brandInk: '#ffffff', brandSoft: '#dcf3e6',
  amarillo: '#915c00', verde: '#117746', azul: '#1a66c6', rojo: '#c42b2b',
  amarilloInk: '#ffffff', amarilloFondo: '#fff3d4', azulFondo: '#e3eefc', verComoFondo: '#e3eefc',
  rojoFondo: '#fde4e4', rojoSuave: '#a32020', peligroInk: '#8f1d1d',
  dorado: '#8f5e0f', doradoSuave: '#7a5208', notaFondo: '#eef3f8', notaBorde: '#c9d6e3',
  brandClaro: '#0f6b3e', mapaQuiero: 'rgba(168, 107, 0, .16)',
  topFondo: '#fdebd3', topInk: '#8a4b00', backoffInk: '#1d5fbf', subeFondo: '#e3eefc', azulInk: '#ffffff',
  moradoFondo: '#ece8fb', moradoInk: '#5b3fc4',
  velo: 'rgba(0, 0, 0, .35)', sombraAviso: 'rgba(0, 0, 0, .2)', flotanteFondo: '#e6f6ee',
  vidrio: 'rgba(255, 255, 255, .8)', vidrioBorde: 'rgba(20, 26, 32, .12)', vidrioBrillo: 'rgba(255, 255, 255, .9)', vidrioSombra: 'rgba(20, 26, 32, .16)',
  lente: 'rgba(220, 243, 230, .85)', lenteBorde: 'rgba(17, 119, 70, .3)',
  graficoBase: '#b8c3cc', graficoZona: 'rgba(0, 0, 0, .05)', graficoPista: '#e3e8ed',
  fgObjeto: '#9aa8b4', fgLejos: '#7d8a95', fgPierna: '#4f5b66', fgPiernaLejos: '#a9b4be',
  hover: '#dde3e9',
};
export const claro = temaClaro() as boolean;
export const tokens = { ...OSCURO, ...(claro ? CLARO : {}) };
// 🔤 Tamaños de letra de la app, en px. En una pantalla se usa el nombre (fontSize: TAMANO.nota), no el número
export const TAMANO = {
  mini: 12, chica: 13, nota: 14, media: 15, base: 16, titulo: 17, destacado: 18,
  cifra: 20, cifraGrande: 22, icono: 24, pantalla: 26, enorme: 34,
};
// ⬜ Esquinas redondeadas (borderRadius: ESQUINA.campo). pildora: chips y etiquetas
export const ESQUINA = { mini: '6px', chico: '8px', campo: '10px', boton: '12px', tarjeta: '14px', pildora: '999px' };
const FUENTE = '"Twemoji Country Flags", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const tema = createTheme({
  palette: {
    mode: claro ? 'light' : 'dark',
    background: { default: tokens.bg, paper: tokens.surface },
    primary: { main: tokens.brand, contrastText: tokens.brandInk },
    secondary: { main: tokens.surface2, contrastText: tokens.ink },
    error: { main: tokens.rojo },
    warning: { main: tokens.amarillo },
    info: { main: tokens.azul },
    success: { main: tokens.verde },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: FUENTE,
    fontSize: TAMANO.base,
    h1: { fontSize: TAMANO.pantalla, fontWeight: 700, lineHeight: 1.25 },
    h2: { fontSize: TAMANO.titulo, fontWeight: 700, lineHeight: 1.4 },
    h3: { fontSize: TAMANO.titulo, fontWeight: 700, lineHeight: 1.4 },
    body1: { fontSize: TAMANO.base, lineHeight: 1.4 },
    body2: { fontSize: TAMANO.nota, lineHeight: 1.4 },
    caption: { fontSize: TAMANO.mini, lineHeight: 1.3 },
    button: { textTransform: 'none', fontWeight: 700, fontSize: TAMANO.base },
  },
  components: {
    // Tarjetas con borde, sin sombra ni degradado (como .tarjeta)
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { padding: 14, borderRadius: tokens.radio, borderColor: tokens.line, backgroundColor: tokens.surface, backgroundImage: 'none' } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    // Botones cómodos para el dedo: 48 px de alto (40 px los pequeños)
    MuiButton: {
      defaultProps: { disableElevation: true, variant: 'contained' },
      styleOverrides: {
        root: {
          minHeight: 48, padding: '10px 16px', borderRadius: 12,
          variants: [
            // El botón "secundario" de la app: gris con borde
            { props: { variant: 'contained', color: 'secondary' }, style: { border: '1px solid ' + tokens.line, '&:hover': { backgroundColor: tokens.hover } } },
            { props: { size: 'small' }, style: { minHeight: 40, padding: '4px 12px', fontSize: 13, borderRadius: 999 } },
          ],
        },
      },
    },
    // Campos: fondo oscuro, 48 px de alto y el borde verde al escribir (como los input de antes).
    // minHeight, boxSizing y outline se fijan aquí porque el CSS de antes le pone estilos a todo <input> y <select>
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.bg, borderRadius: 10, minHeight: 48,
          // Texto largo: el alto lo dan los renglones
          '&.MuiInputBase-multiline': { padding: '10px 12px', '& textarea': { height: 'auto', minHeight: 0, padding: 0, border: 0, borderRadius: 0, resize: 'vertical' } },
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.line },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tokens.muted },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.brand, borderWidth: 2 },
        },
        input: {
          boxSizing: 'border-box', height: 46, minHeight: 0, padding: '10px 12px', border: 0, borderRadius: 'inherit', background: 'none',
          '&:focus': { outline: 'none' },
          '&::placeholder': { color: tokens.muted, opacity: 0.7 },
        },
      },
    },
    MuiNativeSelect: {
      styleOverrides: {
        select: {
          boxSizing: 'border-box', height: 46, minHeight: 0, padding: '10px 32px 10px 12px', border: 0, borderRadius: 'inherit', background: 'none',
          '&:focus': { outline: 'none', background: 'none', borderRadius: 'inherit' },
        },
      },
    },
    MuiFormLabel: { styleOverrides: { root: { fontSize: 14, color: tokens.muted, lineHeight: 1.4, '&.Mui-focused': { color: tokens.muted } } } },
    // Chips de pestañas y de un toque: 44 px (40 px las pequeñas), con borde; la activa en verde
    MuiChip: {
      styleOverrides: {
        root: {
          height: 44, borderRadius: 999, fontSize: 14, fontWeight: 600, fontFamily: FUENTE,
          variants: [
            { props: { size: 'small' }, style: { height: 40, fontSize: 13, '& .MuiChip-label': { paddingLeft: 10, paddingRight: 10 } } },
            { props: { variant: 'outlined' }, style: { borderColor: tokens.line, backgroundColor: tokens.surface, color: tokens.ink } },
            // Elegido: verde suave. El verde lleno queda para el botón de la acción (Guardar, Empezar)
            { props: { variant: 'filled', color: 'primary' }, style: { backgroundColor: tokens.brandSoft, color: tokens.brand, border: '1px solid ' + tokens.brand, '&:hover': { backgroundColor: tokens.brandSoft } } },
          ],
        },
        label: { paddingLeft: 14, paddingRight: 14 },
      },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44, borderRadius: 10, color: tokens.ink } } },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0, square: true },
      styleOverrides: { root: { backgroundColor: 'transparent', backgroundImage: 'none', '&::before': { display: 'none' } } },
    },
    MuiAccordionSummary: { styleOverrides: { root: { minHeight: 44, padding: 0, font: 'inherit', fontWeight: 700 }, content: { margin: 0 } } },
    MuiAccordionDetails: { styleOverrides: { root: { padding: '0 0 8px' } } },
  },
});
