const KEY = "password_recovery_pending";
// reset links expire after an hour, so a leftover flag shouldn't outlive that
const TTL = 60 * 60 * 1000;

export const startRecovery = () => localStorage.setItem(KEY, String(Date.now()));
export const clearRecovery = () => localStorage.removeItem(KEY);

export function isRecoveryPending() {
  const age = Date.now() - Number(localStorage.getItem(KEY) ?? NaN);
  if (age >= 0 && age < TTL) return true;
  clearRecovery();
  return false;
}
