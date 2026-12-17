import { parsePrincipal, parseSessionScope, type IncomingTurn, type TurnOrigin } from '@idaria/channel-sdk';

import { principalFor } from './agentResolution.js';
import { messageHandleOf } from './inbound.js';
import { CHANNEL_TYPE } from './renderer.js';

/** The agent session of an iMessage chat: one per sender number. */
export function sessionScopeFor(chatId: string): string {
  return `${CHANNEL_TYPE}:${chatId}`;
}

/**
 * Where a turn came from, stated by the channel (idaria CHN-10, CHN-21; spec
 * 2042 INV-1). Without it the kernel runs the turn context-free: it never
 * resolves the sender to a person (their User-Cluster), so the run trace of
 * every iMessage turn was dropped as `run-ingest-failed`, and memory and the
 * turn's owner had no context either.
 *
 * Every iMessage chat is a direct chat with one sender number; group chats
 * are dropped at intake. The scope is the `sessionScope` the turn already
 * runs under, so no memory key of the session changes. The principal is the
 * one the resolver gets (`user:custom:<number>`), the speaker the turn's
 * `userRef`, the message id the one the `created` chat message states.
 */
export function turnOriginFor(turn: IncomingTurn): TurnOrigin {
  const principal = parsePrincipal(principalFor(turn.userRef.id));
  const messageId = messageHandleOf(turn.rawEvent);
  return {
    channelType: CHANNEL_TYPE,
    scope: parseSessionScope(sessionScopeFor(turn.chatId)),
    ...(principal ? { principal } : {}),
    chatType: 'direct',
    channelChatId: turn.chatId,
    ...(messageId ? { messageId } : {}),
    speaker: {
      kind: turn.userRef.kind,
      id: turn.userRef.id,
      ...(turn.userRef.displayName ? { displayName: turn.userRef.displayName } : {}),
    },
  };
}
