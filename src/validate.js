export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function isEmail(value) {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
  );
}

/**
 * Normaliza un texto: recorta, exige tipo string y longitud entre min y max.
 * Devuelve null si no es válido.
 */
export function texto(value, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string') return null;
  const limpio = value.trim();
  if (limpio.length < min || limpio.length > max) return null;
  return limpio;
}

export function normalizarEmail(value) {
  if (!isEmail(value)) return null;
  return value.trim().toLowerCase();
}

export function aEntero(value, { min = 0, max = 1 } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

/**
 * Contraseña: 8-200 caracteres, con al menos una letra y un número.
 * Devuelve el mensaje de error o null si es válida.
 */
export function errorPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) {
    return 'La contraseña debe tener entre 8 y 200 caracteres.';
  }
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(value) || !/[0-9]/.test(value)) {
    return 'La contraseña debe incluir al menos una letra y un número.';
  }
  return null;
}
