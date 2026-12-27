/**
 * Connecting a channel with Google's device sign-in (the "TV and Limited Input devices" client
 * Moments uses): start gives the owner a code to enter at google.com/device; poll asks Google,
 * no faster than Google allows, whether they confirmed. Full YouTube access (the youtube scope) is
 * requested, so the channel can take uploads the owner starts from the Library; a grant without it,
 * or with anything other than YouTube, is refused. One sign-in at a time; its device code is encrypted.
 */
import 'server-only';
import {eq, lt} from 'drizzle-orm';
import {db} from '@/db/client';
import {deviceSignIns} from '@/db/schema';
import {decrypt, encrypt} from '@/lib/crypto';
import {fail} from '@/lib/errors';
import {isUuid} from '@/lib/validation';
import type {ConnectPoll, ConnectStart} from '@/types';
import {writeChannelManifest} from './channel-manifest.service';
import {saveConnection} from './channels.service';
import {exchangeDeviceCode, requestDeviceCode} from './google/google-oauth';
import {fullScope, readonlyScope} from './youtube/youtube';

const file = 'src/services/channel-connect.service.ts';
const scopeOf = (id: string) => 'device:' + id;

/** Starts a sign-in (replacing any other in progress) and returns the code to show. */
export async function startConnect(): Promise<ConnectStart> {
  console.info(`[CHANNELS] Connect requested | file: ${file}`);
  const code = await requestDeviceCode(fullScope);
  const id = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = new Date(now + code.expiresIn * 1000);
  await db().batch([
    db().delete(deviceSignIns),
    db()
      .insert(deviceSignIns)
      .values({
        id,
        deviceCode: await encrypt(code.deviceCode, scopeOf(id)),
        userCode: code.userCode,
        verificationUrl: code.verificationUrl,
        interval: code.interval,
        nextPollAt: new Date(now + code.interval * 1000),
        expiresAt,
      }),
  ]);
  return {
    attemptId: id,
    userCode: code.userCode,
    verificationUrl: code.verificationUrl,
    interval: code.interval,
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * True when Google granted full YouTube access and nothing outside YouTube (an earlier read-only
 * grant to the same client may come back alongside it).
 */
function fullGrant(scope: string) {
  const scopes = scope.split(' ').filter(Boolean);
  return (
    scopes.includes(fullScope) &&
    scopes.every(granted => granted === fullScope || granted === readonlyScope)
  );
}

/** Asks Google once (when its interval allows) whether the owner confirmed the code. */
export async function pollConnect(attemptId: unknown): Promise<ConnectPoll> {
  if (!isUuid(attemptId)) fail('This connection has ended. Start again.', 404);
  await db().delete(deviceSignIns).where(lt(deviceSignIns.expiresAt, new Date()));
  const [attempt] = await db().select().from(deviceSignIns).where(eq(deviceSignIns.id, attemptId));
  if (!attempt) return {status: 'expired'};
  const now = Date.now();
  if (attempt.nextPollAt.getTime() > now) return {status: 'pending'};

  const deviceCode = await decrypt<string>(attempt.deviceCode, scopeOf(attempt.id));
  const answer = await exchangeDeviceCode(deviceCode);
  const end = () => db().delete(deviceSignIns).where(eq(deviceSignIns.id, attempt.id));
  if ('error' in answer) {
    if (answer.error === 'authorization_pending' || answer.error === 'slow_down') {
      const interval = attempt.interval + (answer.error === 'slow_down' ? 5 : 0);
      await db()
        .update(deviceSignIns)
        .set({interval, nextPollAt: new Date(now + interval * 1000)})
        .where(eq(deviceSignIns.id, attempt.id));
      return {status: 'pending'};
    }
    await end();
    if (answer.error === 'access_denied') return {status: 'denied'};
    if (answer.error === 'expired_token') return {status: 'expired'};
    console.warn(`[CHANNELS] Connect failed - upstream rejected | file: ${file}`);
    fail('Google could not finish the connection. Start again.', 502);
  }
  await end();
  if (!fullGrant(answer.token.scope)) {
    console.warn(`[CHANNELS] Connect rejected - unexpected scopes | file: ${file}`);
    fail('Allow full YouTube access (and nothing else) to connect the channel.');
  }
  const channel = await saveConnection({
    refreshToken: answer.token.refreshToken,
    grantedScope: answer.token.scope,
    source: 'device',
  });
  await writeChannelManifest();
  return {status: 'connected', title: channel.title};
}
