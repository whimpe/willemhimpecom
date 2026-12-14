import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { clearCookie, openPayload, readCookie, signPayload, writeCookie } from './session.js';

const PASSKEY = 'build_agents_passkey';
const CHALLENGE = 'build_agents_challenge';
const PASSKEY_MAX_AGE = 400 * 24 * 60 * 60;
const CHALLENGE_MAX_AGE = 2 * 60;
const usedChallenges = new Map();

function pruneUsed(now = Date.now()) {
  for (const [challenge, exp] of usedChallenges) {
    if (exp <= now) usedChallenges.delete(challenge);
  }
}

function challengeIsFresh(req, challenge) {
  const stored = openPayload(readCookie(req, CHALLENGE));
  if (!stored || stored.kind !== 'challenge' || stored.challenge !== challenge || stored.exp <= Date.now()) {
    return false;
  }
  pruneUsed();
  return !usedChallenges.has(challenge);
}

function consumeChallenge(challenge) {
  pruneUsed();
  if (!challenge || usedChallenges.has(challenge)) return false;
  usedChallenges.set(challenge, Date.now() + CHALLENGE_MAX_AGE * 1000);
  return true;
}

async function verifyOrNull(run) {
  try {
    return await run();
  } catch {
    return null;
  }
}

function readPasskey(req) {
  const stored = openPayload(readCookie(req, PASSKEY));
  if (!stored || stored.kind !== 'passkey' || !stored.id || !stored.publicKey) return null;
  return stored;
}

function rememberChallenge(req, res, challenge) {
  writeCookie(
    res,
    CHALLENGE,
    signPayload({ kind: 'challenge', challenge, exp: Date.now() + CHALLENGE_MAX_AGE * 1000 }),
    CHALLENGE_MAX_AGE,
    req,
  );
}

export function passkeyRegistered(req) {
  return Boolean(readPasskey(req));
}

export function clientContext(req) {
  const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
  return { origin, rpID: new URL(origin).hostname };
}

export async function registrationOptions(req, res) {
  const { rpID } = clientContext(req);
  const existing = readPasskey(req);
  const options = await generateRegistrationOptions({
    rpName: 'Willem Himpe',
    rpID,
    userName: 'willem',
    userDisplayName: 'Willem Himpe',
    attestationType: 'none',
    preferredAuthenticatorType: 'localDevice',
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      userVerification: 'required',
      residentKey: 'required',
    },
    excludeCredentials: existing ? [{ id: existing.id, transports: existing.transports }] : [],
  });
  rememberChallenge(req, res, options.challenge);
  return options;
}

export async function registrationVerify(req, res, response) {
  const { origin, rpID } = clientContext(req);
  const verification = await verifyOrNull(() => verifyRegistrationResponse({
    response,
    expectedChallenge: (challenge) => challengeIsFresh(req, challenge),
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  }));
  if (!verification?.verified) return false;
  const stored = openPayload(readCookie(req, CHALLENGE));
  if (!stored || !consumeChallenge(stored.challenge)) return false;
  clearCookie(res, CHALLENGE, req);
  const credential = verification.registrationInfo.credential;
  writeCookie(res, PASSKEY, signPayload({
    kind: 'passkey',
    id: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString('base64url'),
    counter: credential.counter,
    transports: credential.transports || [],
  }), PASSKEY_MAX_AGE, req);
  return true;
}

export async function authenticationOptions(req, res) {
  const existing = readPasskey(req);
  if (!existing) return null;
  const { rpID } = clientContext(req);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'required',
    allowCredentials: [{ id: existing.id, transports: existing.transports }],
  });
  rememberChallenge(req, res, options.challenge);
  return options;
}

export async function authenticationVerify(req, res, response) {
  const existing = readPasskey(req);
  if (!existing) return false;
  const { origin, rpID } = clientContext(req);
  const verification = await verifyOrNull(() => verifyAuthenticationResponse({
    response,
    expectedChallenge: (challenge) => challengeIsFresh(req, challenge),
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: existing.id,
      publicKey: Buffer.from(existing.publicKey, 'base64url'),
      counter: existing.counter || 0,
      transports: existing.transports,
    },
  }));
  if (!verification?.verified) return false;
  const stored = openPayload(readCookie(req, CHALLENGE));
  if (!stored || !consumeChallenge(stored.challenge)) return false;
  clearCookie(res, CHALLENGE, req);
  writeCookie(res, PASSKEY, signPayload({
    ...existing,
    kind: 'passkey',
    counter: verification.authenticationInfo.newCounter,
  }), PASSKEY_MAX_AGE, req);
  return true;
}
