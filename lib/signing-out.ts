/** Tells a session the person closed apart from one that ended by itself. */
let signingOut = false;

export function markSigningOut(value: boolean) {
  signingOut = value;
}

export function isSigningOut(): boolean {
  return signingOut;
}
