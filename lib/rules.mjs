/** Pure rules shared by server actions and dependency-free tests. */
export function hasFileSignature(bytes, mime) {
  if (mime === 'application/pdf') return Buffer.from(bytes.subarray(0, 5)).toString('ascii') === '%PDF-';
  if (mime === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mime === 'image/png') return Buffer.from(bytes.subarray(0, 8)).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return false;
}
export function canManageAccount(actor, target) {
  if (actor.id === target.id || !actor.active) return false;
  return (actor.role === 'super_admin' && target.role === 'org_admin') ||
    (actor.role === 'org_admin' && ['employee','store_manager'].includes(target.role) && actor.organisation_id === target.organisation_id);
}
export function dateRangeValid(start, end) {
  return /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end) && end >= start;
}
