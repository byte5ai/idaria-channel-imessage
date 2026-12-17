import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import type { IncomingTurn } from '@idaria/channel-sdk';

import { createdEventFor } from '../src/chatEvents.js';
import { createLruSet, evaluateInbound, messageHandleOf, type SendbluePayload } from '../src/inbound.js';
import { sessionScopeFor, turnOriginFor } from '../src/turnOrigin.js';

const SENDER = '+491701234567';

const payload = (over: Partial<SendbluePayload> = {}): SendbluePayload => ({
  from_number: SENDER,
  content: 'Hallo',
  status: 'RECEIVED',
  is_outbound: false,
  message_handle: 'mh-1',
  sendblue_number: '+15550001111',
  ...over,
});

function turnOf(p: SendbluePayload): IncomingTurn {
  const result = evaluateInbound(p, { channelId: 'imessage-channel', allowlist: new Set<string>(), seen: createLruSet(8) });
  if (!('turn' in result)) throw new Error(`payload dropped: ${result.drop}`);
  return result.turn;
}

describe('turnOriginFor', () => {
  it('states an iMessage direct chat with the sender as principal and speaker', () => {
    const origin = turnOriginFor(turnOf(payload()));
    assert.deepEqual(origin, {
      channelType: 'imessage',
      scope: { kind: 'chat', chatId: `imessage:${SENDER}` },
      principal: { kind: 'user', userId: `custom:${SENDER}` },
      chatType: 'direct',
      channelChatId: SENDER,
      messageId: 'mh-1',
      speaker: { kind: 'custom', id: SENDER },
    });
  });

  it('keeps the scope of the session the turn runs under', () => {
    const turn = turnOf(payload());
    assert.equal(sessionScopeFor(turn.chatId), `imessage:${SENDER}`);
    assert.deepEqual(turnOriginFor(turn).scope, { kind: 'chat', chatId: sessionScopeFor(turn.chatId) });
  });

  it('states no message id when Sendblue names none', () => {
    const origin = turnOriginFor(turnOf(payload({ message_handle: '  ' })));
    assert.equal('messageId' in origin, false);
  });

  it('states the same message id as the created chat message', () => {
    const p = payload({ message_handle: ' mh-42 ' });
    const turn = turnOf(p);
    const event = createdEventFor(p, {
      channelId: turn.channelId,
      channelType: 'imessage',
      line: '+15550001111',
      chatId: turn.chatId,
      text: turn.text,
      now: 0,
    });
    assert.equal(turnOriginFor(turn).messageId, 'mh-42');
    assert.equal(event.messageId, 'mh-42');
  });
});

describe('messageHandleOf', () => {
  it('reads a trimmed message_handle', () => {
    assert.equal(messageHandleOf({ message_handle: ' mh-7 ' }), 'mh-7');
  });

  it('is undefined for anything that names no handle', () => {
    for (const raw of [undefined, null, 'mh-1', {}, { message_handle: '' }, { message_handle: 7 }]) {
      assert.equal(messageHandleOf(raw), undefined, JSON.stringify(raw));
    }
  });
});
