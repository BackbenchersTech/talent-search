import { randomBytes } from 'node:crypto';

// The token in a recipient's link is their only credential, so it has at least 128 bits.
export const generateRecipientToken = () => randomBytes(16).toString('base64url');
