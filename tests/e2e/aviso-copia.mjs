// El aviso de arriba copia la nota larga (el enlace) de un toque, sin «Toca hoy».
// Una nota corta no trae botón. El mismo botón está al abrir el recordatorio.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/aviso-copia.mjs <carpeta>
import { ayudas } from './ayudas.mjs';

const URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfY3hiK2bwi3jy/viewform?usp=pp_url&entry.1=DIEGO+ALEJANDRO+ZAPATA+VANEGAS&entry.2=' + 'CUMPLE&entry.3=NO&'.repeat(40);

export default async (p) => {
  const a = ayudas(p, 'Aviso copiar'), { paso, falla } = a;
  const seSale = () => p.ev(`(()=>{const d=document.documentElement;return d.scrollWidth>d.clientWidth+1})()`);
  const medir = async (donde) => { falla(!(await seSale()), 'en ' + donde + ' el aviso se sale de la pantalla'); };

  await p.computador();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  await p.ev(`navigator.clipboard.writeText=(t)=>{window.__copiado=t;return Promise.resolve()}`);
  await p.ev(`(async()=>{
    const E = await import('/src/estado.js');
    const F = await import('/src/fechas.js');
    const ayer = F.sumarDias(F.iso(), -1);
    const lista = E.e().recordatorios.lista;
    lista.unshift({ id: 'r-corta-e2e', nombre: 'nota corta e2e', icono: '📌', cadaDias: 1, nota: 'vaso', hechos: [{ fecha: ayer }] });
    lista.unshift({ id: 'r-copia-e2e', nombre: 'llenar preoperacional', icono: '📌', cadaDias: 1, nota: ${JSON.stringify(URL)}, hechos: [{ fecha: ayer }] });
    E.guardar();
  })()`);
  await a.esperar('[data-aviso-rec="r-copia-e2e"] [data-t=aviso-copiar]');
  await a.esperar('[data-aviso-rec="r-copia-e2e"] [data-t=aviso-abrir]');
  falla((await p.ev(`document.querySelector('[data-aviso-rec="r-copia-e2e"] [data-t=aviso-abrir]').getAttribute('href')`)) === URL, 'Abrir no lleva al enlace');
  falla((await p.cuantos('[data-aviso-rec="r-corta-e2e"] [data-t=aviso-abrir]')) === 0, 'una nota corta también muestra Abrir');
  falla((await p.cuantos('[data-aviso-rec="r-corta-e2e"] [data-t=aviso-copiar]')) === 0, 'una nota corta también muestra Copiar');
  const tarjeta = await p.ev(`document.querySelector('[data-aviso-rec="r-copia-e2e"]').parentElement.textContent`);
  falla(String(tarjeta).includes('Toca hoy') && String(tarjeta).includes(URL.slice(0, 40)), 'el aviso no muestra el enlace: ' + String(tarjeta).slice(0, 180));
  await medir('el computador');
  await p.foto('aviso-copia-pc');

  await p.ev(`document.querySelector('[data-aviso-rec="r-copia-e2e"] [data-t=aviso-copiar]').scrollIntoView({block:'center'})`);
  await p.tocar('[data-aviso-rec="r-copia-e2e"] [data-t=aviso-copiar]');
  await a.dormir(300);
  const copiado = await p.ev('window.__copiado') || '';
  falla(copiado === URL, 'no copió solo el enlace: ' + String(copiado).slice(0, 120));
  falla(!String(copiado).includes('Toca hoy'), 'copió también «Toca hoy»');
  falla((await a.aviso()).includes('observaciones'), 'no avisó para pegarlo en observaciones: ' + await a.aviso());
  const hechos = await p.ev(`(async()=>{ const E = await import('/src/estado.js'); return E.e().recordatorios.lista.find(x=>x.id==='r-copia-e2e').hechos.length; })()`);
  falla(hechos === 1, 'Copiar marcó el recordatorio como hecho');
  await paso('copiado');

  await p.celular();
  await a.dormir(250);
  await medir('el celular');
  await p.ev(`document.querySelector('[data-aviso-rec="r-copia-e2e"]').scrollIntoView({block:'center'})`);
  await p.foto('aviso-copia-cel');
  await p.pantalla(320, 640, true);
  await a.dormir(250);
  await medir('el celular chico');
  await p.foto('aviso-copia-320');
  await p.computador();

  await p.ir('recordatorios');
  await a.esperar('#vista h1');
  falla((await p.cuantos('[data-t=aviso-copiar]')) === 0, 'en Recordatorios el aviso de arriba sigue saliendo');
  await p.tocar('[data-accion=rec-pestana][data-v=todos]');
  await a.dormir(300);
  await p.ev(`document.querySelector('[data-accion=rec-abrir][data-id="r-copia-e2e"]').scrollIntoView({block:'center'})`);
  await p.tocar('[data-accion=rec-abrir][data-id="r-copia-e2e"]');
  await a.esperar('[data-rec-id="r-copia-e2e"] [data-t=rec-copiar]');
  falla((await p.ev(`document.querySelector('[data-rec-id="r-copia-e2e"] [data-t=rec-abrir-enlace]').getAttribute('href')`)) === URL, 'en la lista Abrir no lleva al enlace');
  await p.ev(`document.querySelector('[data-rec-id="r-copia-e2e"] [data-t=rec-copiar]').scrollIntoView({block:'center'})`);
  await p.tocar('[data-rec-id="r-copia-e2e"] [data-t=rec-copiar]');
  await a.dormir(300);
  falla((await p.ev('window.__copiado')) === URL, 'en la lista no copió el enlace');
  await p.pantalla(320, 640, true);
  await a.dormir(250);
  await medir('la lista a 320');
  await p.foto('aviso-copia-lista-320');
};
