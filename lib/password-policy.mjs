export const PASSWORD_PATTERN='(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9\\s]).{8,128}';
export const PASSWORD_HELP='At least 8 characters, including an uppercase letter, a lowercase letter, a number and a symbol.';
export function validPassword(password){return typeof password==='string'&&password.length>=8&&password.length<=128&&/[a-z]/.test(password)&&/[A-Z]/.test(password)&&/[0-9]/.test(password)&&/[^a-zA-Z0-9\s]/.test(password);}
