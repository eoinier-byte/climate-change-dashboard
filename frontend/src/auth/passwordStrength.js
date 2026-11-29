// How strong a new password looks, from 0 (empty) to 4, for the bar under the field (design/Auth-register.dc.html).
// It is only a guide while typing: the server decides what it accepts (formErrors.js shows its messages).
import { MIN_PASSWORD_LENGTH } from './validation';

const COMMON = ['password', 'password1', '12345678', 'qwertyui', 'iloveyou', 'sunshine'];

export const STRENGTH_NAMES = ['', 'Weak', 'Fair', 'Good', 'Strong'];

export function passwordStrength(password) {
  if (!password) return 0;
  // One point each for: long enough, not a common password, letters and numbers together, 12 or more characters
  const points = [
    password.length >= MIN_PASSWORD_LENGTH,
    !COMMON.includes(password.toLowerCase()),
    /\d/.test(password) && /\p{L}/u.test(password),
    password.length >= 12,
  ].filter(Boolean).length;
  // A short or common password is never better than weak
  if (password.length < MIN_PASSWORD_LENGTH || COMMON.includes(password.toLowerCase())) return 1;
  return points;
}
