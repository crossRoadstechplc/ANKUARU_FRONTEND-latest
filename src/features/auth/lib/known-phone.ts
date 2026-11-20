/**
 * The trader number last signed in on this device, so the next sign-in asks only
 * for the PIN. It stays after signing out (that is the point) and is forgotten
 * with "Not you?". Browser storage may be unavailable; then the form asks for the
 * number as usual.
 */
const KEY = "ankuaru-known-phone";

export function readKnownPhone(): string | null {
  try {
    const value = localStorage.getItem(KEY);
    return value && /^\+\d{7,15}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function rememberPhone(phone: string) {
  try {
    localStorage.setItem(KEY, phone);
  } catch {
    // Signing in still works; the number is just asked for next time.
  }
}

export function forgetPhone() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** "+251911223344" → "+251 9•• ••• 344", enough to recognise on a shared device. */
export function maskPhone(phone: string) {
  const match = /^(\+251)(\d)(\d{5})(\d{3})$/.exec(phone);
  if (match) return `${match[1]} ${match[2]}•• ••• ${match[4]}`;
  return phone.length > 6 ? `${phone.slice(0, 4)}•••${phone.slice(-3)}` : phone;
}
