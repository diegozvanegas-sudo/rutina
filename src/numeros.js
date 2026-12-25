// 🔢 Leer los números que escribe la persona (sin pantalla): plata, enteros (pasos, km) y decimales (peso, medidas).
// Aquí el punto separa miles y la coma decimales, pero la gente escribe de las dos formas.

// "25.000", "25000", "25k", "1,5M", "119.900,00" → pesos enteros. Vacío, texto o negativo → 0
export function leerMonto(texto) {
  let s = String(texto || '').trim().toLowerCase().replace(/\$|\s/g, '');
  const mult = /m$/.test(s) ? 1e6 : /k$/.test(s) ? 1e3 : 1;
  s = s.replace(/[km]$/, '');
  // Con multiplicador la coma o el punto son decimales (1,5M). Sin él, separan miles, salvo que al final queden uno o dos
  // dígitos: son los centavos, como los muestra el banco
  if (mult > 1) s = s.replace(',', '.');
  else {
    const c = s.match(/^(.*\d)[.,](\d{1,2})$/);
    s = c ? c[1].replace(/[.,]/g, '') + '.' + c[2] : s.replace(/[.,]/g, '');
  }
  const n = Number(s) * mult;
  return isFinite(n) && n > 0 ? Math.round(n) : 0;
}

// "8.000", "8,000", "12 345", 8000 → entero. null si no es un número
export function leerEntero(texto) {
  let s = String(texto ?? '').trim();
  if (!s) return null;
  s = /^-?\d{1,3}([.,\s]\d{3})+$/.test(s) ? s.replace(/[.,\s]/g, '') : s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : null;
}

// "80,5" o "80.5" → 80.5. null si no es un número o se sale del rango
export function leerDecimal(texto, min = -Infinity, max = Infinity) {
  const s = String(texto ?? '').trim().replace(',', '.'), n = Number(s);
  return s && Number.isFinite(n) && n >= min && n <= max ? n : null;
}
