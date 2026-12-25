// La clave de un comercio a partir de la descripción del banco: la usan el extracto (extracto.js) y las cuotas (cuotas.js)
const RUIDO = /\b(compra|compras|pago|pagos|pse|pos|en|de|del|la|el|los|las|a|por|con|y|internet|web|online|tarj(eta)?|tdc|tc|deb(ito)?|cred(ito)?|trx|transacc?(ion)?|ref(erencia)?|no|nro|num|cop|col|bogota|medellin|cali|co|sas|s\.?a\.?s?|ltda|visa|mastercard|master|dcto|sucursal|virtual|app)\b/g;
export function claveDe(desc) {
  const t = String(desc || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(RUIDO, ' ').replace(/\s+/g, ' ').trim();
  // Las palabras con letras (d1 sí; 234 o 0045 no: son sucursales y referencias)
  return t.split(' ').filter((w) => w.length > 1 && /[a-z]/.test(w)).slice(0, 3).join(' ') || String(desc || '').trim().toLowerCase().slice(0, 20);
}
