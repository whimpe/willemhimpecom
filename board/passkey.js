import fs from 'node:fs';
import path from 'node:path';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';

const FILE = path.join(process.cwd(), 'data', 'passkey.json');
const challenges = new Map();

function rememberChallenge(challenge) {
  challenges.set(challenge, Date.now() + 5 * 60 * 1000);
}

function challengeIsLive(challenge) {
  const expires = challenges.get(challenge);
  challenges.delete(challenge);
  return Boolean(expires && expires > Date.now());
}

export function passkeyRegistered() {
  return fs.existsSync(FILE);
}

function loadPasskey() {
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function savePasskey(credential) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({
    id: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString('base64url'),
    counter: credential.counter,
    transports: credential.transports || [],
  }));
}

export function clientContext(req) {
  const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
  return { origin, rpID: new URL(origin).hostname };
}

export async function registrationOptions(req) {
  const { rpID } = clientContext(req);
  const existing = passkeyRegistered() ? loadPasskey() : null;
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
  rememberChallenge(options.challenge);
  return options;
}

export async function registrationVerify(req, response) {
  const { origin, rpID } = clientContext(req);
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: challengeIsLive,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });
  if (!verification.verified) return false;
  savePasskey(verification.registrationInfo.credential);
  return true;
}

export async function authenticationOptions(req) {
  if (!passkeyRegistered()) return null;
  const existing = loadPasskey();
  const { rpID } = clientContext(req);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'required',
    allowCredentials: [{ id: existing.id, transports: existing.transports }],
  });
  rememberChallenge(options.challenge);
  return options;
}

export async function authenticationVerify(req, response) {
  if (!passkeyRegistered()) return false;
  const existing = loadPasskey();
  const { origin, rpID } = clientContext(req);
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challengeIsLive,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: existing.id,
      publicKey: Buffer.from(existing.publicKey, 'base64url'),
      counter: existing.counter,
      transports: existing.transports,
    },
  });
  if (!verification.verified) return false;
  existing.counter = verification.authenticationInfo.newCounter;
  fs.writeFileSync(FILE, JSON.stringify(existing));
  return true;
}
