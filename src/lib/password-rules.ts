export const PASSWORD_MIN_LENGTH = 8;

/**
 * Reglas de la contraseña nueva. Devuelve el mensaje de error o null si todo está correcto.
 */
export function validarNuevaPassword(password: string, confirmacion: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `La nueva contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (password !== confirmacion) {
    return "Las contraseñas no coinciden.";
  }
  return null;
}
