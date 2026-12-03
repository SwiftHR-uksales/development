import {randomBytes,createHash} from 'node:crypto';
export const INVITATION_HOURS=24;
export const validInvitationToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
export const invitationHash=token=>createHash('sha256').update(token).digest('hex');
export const newInvitationToken=()=>randomBytes(32).toString('base64url');
