// Household invite codes. The database default generates a 16-char hex string
// (encode(gen_random_bytes(8), 'hex')). These helpers normalise user input so a
// pasted or hand-typed code matches regardless of case or stray punctuation.

/** Strip everything that is not alphanumeric and lowercase, to match the hex code. */
export function normaliseInviteCode(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Build the full shareable join URL for a household. */
export function inviteUrl(code: string, baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, '')}/join/${code}`;
}
