# Changelog

## 0.8.1

- **Every turn states its origin** (idaria CHN-10, CHN-21; spec 2042 INV-1). The channel handed the agent runtime only the text, the session and the sender's number, so the kernel ran every iMessage turn context-free: it never resolved the sender to a person (User-Cluster), dropped the run trace of every turn and of every routine run as `run-ingest-failed` (`User-Cluster user:<number> not found`), and gave the turn no chat context for memory. `chat()` now gets a `TurnOrigin`, on the bound path and on a reject alike: channel `imessage`, the scope of the existing session (`imessage:<number>`, no memory key of the session changes), chat type `direct`, the number as `channelChatId`, the sender as principal (`user:custom:<number>`, as the resolver gets it) and speaker, and Sendblue's `message_handle` as `messageId`, the same id the `created` chat message states (one reader, `messageHandleOf`).
- Behaviour change on update: the kernel now resolves each sender number to its own person in idaria and gives the turn the chat context tier of that chat. What the agent remembered from earlier, context-free iMessage turns stays where it was written. Linking a number to an idaria account stays an administrator's decision.

## 0.8.0

- **Breaking: needs idaria kernel 2.x.** The channel follows the kernel's renamed code names (byte5ai/idaria#2978, hard cut, no alias): it builds against `@idaria/plugin-api` 2.0.0 and `@idaria/channel-sdk` 0.5.0 (neither on npm yet when this was written), and `compat.core` is `>=2.0.0 <3.0`. An older kernel refuses this version; kernel 2.x refuses the versions before it. In the code: `chatId`, `chatType`, `chatKey`, `chatRef`, `chatDelivery`, `emitChatMessage` / `reportChatMessage`, `registerChatSendProvider` / `sendToChat`, `ChatMessageEvent`. The plugin's own names follow (`src/chatEvents.ts`, `AnswerEntry.chatId`, `resolveOpenForChat`); the channel directory is named by its new route `GET /api/v1/admin/channels`.
- A stored delivery reference (triggers, routines) is now written and read as `{ kind: "channel", channelId, chatId }`. The kernel's migration rewrites the references this channel stored as `conversationId`; this version must be installed together with the kernel update, an older version does not read a migrated reference. Open answer links live in memory only and are not affected. No setup field, vault key or route of the plugin changed.
- **Texts use the words of the idaria glossary** (binding glossary of 2026-12-08, `docs/terminology.md` in byte5ai/idaria). README, manifest guide, comments, test titles and the texts people read now say administrator (was operator, Betreiber), chat (was conversation, Unterhaltung, Gespräch), kernel (was middleware), agent runtime or agent (was orchestrator), moderation and moderator (was facilitation, Facilitator), Privacy Shield (was privacy guard), model provider (was LLM provider), fact check (was verifier), Konsultation (was Rückfrage between agents), Tools (was Werkzeuge) and idaria Hub (was plugin hub). Visible changes: the answer page and the "no agent assigned" notice say "Chat" and "Administrator", the binding-key hint reads "binds every chat on this line", and two error texts say "agent runtime" and "chat". The web interface for administrators is called "idaria Admin" in these texts (was "admin UI", "web UI", "web-ui"); `scripts/build-zip.mjs` says "idaria Hub".

## 0.7.0 (ships with the idaria core release that publishes `@idaria/plugin-api` 1.139.0)

- **The channel directory goes through the SDK contract** (idaria ADR 0446, byte5ai/idaria#2720). `channelDirectoryRegistry@1` is typed by `ChannelDirectoryRegistry` of `@idaria/channel-sdk` 0.4.0; the local shim `ChannelDirectoryRegistryShim` is gone. The kernel binds the entry to the calling plugin and takes a directory only for a channel type it holds; a refused registration is logged and skips the `/operator/channels` row instead of failing the activation itself. This is a defensive path: a type held by another plugin is also refused by the kernel's other channel calls (for example the routines sender on a host with a database), which still fail the activation. Any other error of the registry still fails it, as before. `close()` removes the entry only when it was registered.
- **`compat.core` is `>=1.139.0 <2.0`** (was `>=1.120.0`), equal to the `@idaria/plugin-api` devDependency 1.139.0; `@idaria/channel-sdk` 0.4.0. The next released version installs only on an idaria core with plugin-api 1.139.0 or newer; installed versions keep running (ADR 0446: the published plugin already registers only its own type).

## 0.6.2 - 2026-12-08

- Failure texts the channel hands to the kernel and to its admin page (send outcomes, last error) are now fixed English sentences with a code and, where known, the HTTP status; what Sendblue answered goes to the server log only (idaria ADR 0406). The client's error message no longer carries the response body.
- Build: `@idaria/plugin-api` and `@idaria/channel-sdk` from npm (exact devDependencies, ADR 0405); no idaria checkout needed. Packaging fails if the plugin-api version and the `compat.core` lower bound differ.
- Rollout: `compat.core` is now `>=1.120.0 <2.0`, so the next release installs only on idaria core v0.271.1 or newer. idaria.byte5.net runs v0.267, so publish to the Hub only after its next deploy.
- The `package.json` inside the ZIP carries no `devDependencies` (ADR 0405 §7).

## 0.6.1 - 2026-11-30

- The link-preview banner `assets/og/preview.jpg` (and its source `assets/og/preview-source.svg`) now shows the idaria brand: mark and Archivo wordmark in ink on the light ground, same layout as the website og image. Text and size (1200×630) are unchanged apart from the tagline. The banner ships inside the plugin zip, so installs see it only after the next version is published.

## 0.6.0

<!-- rebrand-keep:start -->
### Product rename omadia -> idaria

- The plugin id is now `@idaria/channel-imessage` (was `@omadia/channel-imessage`). Hard cut, no alias for the old id.
- Peer/dev dependencies moved from `@omadia/{plugin-api,channel-sdk}` to `@idaria/*`; `tsconfig` paths, test bundle externals and the hub URL (`https://hub.idaria.ai`) follow.
- Answer pages (`/answers`) carry the idaria brand text and `og:site_name`. `assets/og/preview.jpg` still shows the old wordmark (outlined glyphs, not re-rendered).
- `tsconfig.json` and `scripts/test.mjs` reference the kernel as `../idaria/middleware/…`.
<!-- rebrand-keep:end -->
- Unchanged: behaviour, setup fields, routes and webhook paths.

## 0.5.0

Reminders, triggers and routines on iMessage (byte5ai/idaria#1086, spec 2042 §5.12).

- **Every answered turn opens the kernel's routines scope** (`routinesIntegration.beginRoutineTurn`) around `agent.chat`, with the sender number the agent sees as `userId`, `channel: 'imessage'` and the delivery ref `{ kind: 'channel', channelId, conversationId: <number> }`. Only then does the kernel offer `manage_routine` and the trigger tools here. `conductorBinding: false` (as Telegram and WhatsApp): one line shared by every agent is not where the person's Conductor reminders go. A refused turn opens no scope.
- **Deliveries** go out through a proactive sender registered as `imessage` (`publishProactiveSend`), through the one emitter with the turns' speaker history: an agent's message gets a name line where an answer would, a kernel text is `system`, `NO_REPLY` is dropped. A ref naming a bot (`asChannelKey`; every agent shares the one line), a non-number, or a number outside the allowlist is refused (the run fails, nothing is sent). The number check is shared with the send providers (`numberRefusal`). The sender is removed on close.
- `routinesIntegration@1` is declared under `optional_requires`. Without the service (no database) everything runs as before.

## 0.4.1

User-visible texts no longer say "Orchestrator" (spec 2042 §6 criterion 12, `docs/terminology.md`): the manifest description, the package description, the README and the admin page now speak of your agents and the agent runtime.

- Test: every emitter path (agent answer, pace acknowledgement, kernel notice, failed turn, refusal, DM through the shared line) is driven and names its speaker (criterion 5).

## 0.4.0

Agents as colleagues (epic byte5ai/idaria#2042, issue #2). **Needs a kernel
that provides the speaker, plain-text renderer, decoration registry and pace
contracts (idaria#2045, #2086, #2087, branch S6): do not publish before that
kernel runs on the target instance.**

- **Answers render through the SDK plain-text renderer** (`renderPlainAnswer`).
  A name line (`Mira:`) only where the speaker would be unclear (a second agent
  spoke in the conversation, or the speaker changed), never on every message.
  A consulted colleague's contribution is a plain `Mira: ...` paragraph. A kernel
  `system` notice is its own text, not under an agent's name.
- **Removed: follow-up lists (`💡 Du kannst auch fragen`) and the disclaimer
  line.** They are not declared decorations for this channel. The AI disclosure
  stays in the answer text as the operator's `ai_disclosure_frequency` renders it.
- **Choice cards are numbered** (`1) ...`) and answered by replying with the
  number; the plugin maps a bare number back to the option's value. The
  "Bitte antworte mit einer der Optionen" line is gone.
- **The choice answer link is no longer sent** while the decoration registry
  does not declare `decision_card` for `imessage` (it lists Teams and web only).
  Routes, store and settings are unchanged and the link returns once declared.
- **One emitter.** Every message, an agent's answer or a notice of the channel,
  carries its speaker (`system` for the channel's own notices) and leaves through
  `src/emit.ts`; a test counts the `sendMessage` call sites.
- **Agent selection.** The sender's principal is passed to the channel resolver
  so the kernel can apply the user's `/agent <Name>` selection ahead of a binding.
  `/agent ...` is sent to idaria unchanged (no parser in the plugin; iMessage has
  no native commands) and the kernel's notice is shown. An unavailable agent is
  named in the kernel's system notice and never replaced by another agent
  (INV-7). See "Resolver contract" below for the final rules.
- **Pace.** The agent call runs through `runPacedTurn`: typing indicator, one
  acknowledgement after about 8 s (under the agent's speaker, see below), no
  progress chatter. There is no reply window
  (the webhook is answered at once).
- **Resolver contract (idaria#2055, S1).** The channel resolver answers `bound` or
  `reject` (no `fallback`, no `match`). The first key (sender, then line) that
  binds decides; a reject that names an agent ends the search (INV-7). On a
  reject the text still goes to the resolver's ChatAgent (it carries out
  `/agent`, `/agent` empty = clear, `/agents` = list) and only its `system`
  answer is sent; an agent-voiced answer on a reject is withheld. Without a
  ChatAgent or notice the channel's own "no agent assigned" text goes out as
  `system`. No `agentSelection` use, no `parseAgentCommand`, no extra
  `optional_requires`.
- **Principal** is `channelUserPrincipal({ kind: 'custom', id: <number> })`,
  `user:custom:+49…` (was `user:<number>`). `custom` because `ChannelUserKind`
  has no iMessage member and the turn's `userRef` must use one; the kernel derives
  the same principal from it. No e-mail: Sendblue does not verify one.
- **Speaker up front.** The pace acknowledgement is sent under the agent the
  resolver named before the answer (`ChannelResolveResult.speaker`), not as
  `system`. An answer without a speaker takes the resolver's speaker; with
  neither it is **withheld** and the sender gets a `system` notice (fail-closed;
  the old "warn and send anyway" is gone). Without a resolver no speaker is known
  beforehand and no acknowledgement is sent.
- **Send providers, polls and cards as text (criterion 30).** `TargetedSend` and
  `ConversationSend` providers deliver plain text and declare nothing else (no
  `poll`, `card`, `asChannelKey`, `mentions`, `aiLabel`). Polls and question cards
  need no plugin code: the kernel posts them as numbered text and turns a typed
  reply into the `card_answer` (idaria c510bf5c4). The plugin reports every
  accepted inbound message as a `created` conversation message (direct,
  `addressedToBot: true`, no `replyToMessageId`: Sendblue reports none) and starts
  no turn where the kernel reads every message (`conversationDelivery` `all`).
  The report is `await core.reportConversationMessage(event)` (idaria 28da9b54a,
  capped at 1.5 s): `answeredCard: true` means the kernel took the message as the
  typed answer, so **no turn** (no acknowledgement, no agent answer); a timeout or
  failure counts as not consumed and the turn runs. Without the method the event
  is emitted fire-and-forget and the turn runs as before.
  Numbers outside the allowlist are `not_permitted`.
- **No singleton fallback.** With a resolver published every turn, a refusal
  included, uses the ChatAgent of the resolve result (`resolveChannelRoute`);
  `chatAgent@1` (a refuser since S1) is looked up per turn and only on a host
  without a resolver. Activation no longer fails when it is absent.
- **Selection key** is the sender number (narrowest conversation key), the line
  second; rank and its consequence are documented in the README. No locale is
  passed (Sendblue does not report one).
- **compat.core** is the placeholder `>=1.75.0 <2.0` (the parent session sets the
  final floor and the version when the kernel lands).
- README (EN, DE): per-agent identity is **not supported** (one Sendblue line
  per installation; what multiple lines would take and why it is not built),
  `/agent` selection, what an answer looks like, groups unsupported.
- Tests: criterion 5 (emitter paths), 29/30 (plain text, channel parity),
  31 (decoration registry), resolution order, pace with a manual clock. The
  suite runner now aliases both the channel SDK and plugin-api dists
  (`IDARIA_CHANNEL_SDK_DIST`, `IDARIA_PLUGIN_API_DIST`).

## 0.3.1

- **A conversation without an Agent is refused in the chat**
  (byte5ai/idaria#1598). When the host's binding resolver rejects every key of
  a turn — no binding on the sender, none on the line, no platform fallback
  Agent — the sender is told that no Agent is assigned to the conversation.
  Before, the turn went to the default agent, whose own refusal came back as
  "an error occurred, please try again" and turned the channel status red
  although the channel was working.
- **A resolver error refuses the turn as well** instead of handing it to the
  default agent: whether a binding exists is unknown at that point, and another
  orchestrator would answer with its own grants. The sender gets the
  "try again" notice. The default agent still answers on a host that publishes
  no resolver.
- Neither refusal changes the channel status; no typing indicator is shown for
  a refused turn.
- **Manifest texts are `{ en, de }` maps** (byte5ai/idaria#1401):
  `identity.description` and the label and help of all nine setup fields. They
  were German-only strings and showed in German in an English UI.
- README: the agent-binding section describes the refusal.

## 0.3.0

The channel no longer needs anything from the idaria core to be reachable. Its
public routes are served through a public path the operator grants
(byte5ai/idaria#410).

- **Public routes go through `ctx.routes.register` with `auth: 'custom'`**
  instead of `core.registerRouter`. The manifest declares `/api/imessage` under
  `permissions.public_paths`. The host serves a plugin route without an
  operator session only for a declared, operator-granted prefix registered this
  way; a router mounted with `core.registerRouter` stays behind the session
  gate and answers 401 to every Sendblue delivery.
- **Operator action on install and on upgrade from 0.2.x:** grant
  `/api/imessage` (install dialog, or plugin page → Grants). Until then the
  webhook and every answer link are not reachable. The webhook URL registered
  in the Sendblue dashboard does not change.
- **`compat.core` is now `>=1.47.0 <2.0`.** The host claims public paths for
  channel plugins since byte5ai/idaria#1616; an older host refuses the install
  instead of answering every delivery with 401.
- The admin UI stays on `/api/imessage-channel/admin`, behind the operator
  login, and is not part of the grant.
- `userRef.kind` is `custom`. The host SDK's `ChannelUserKind` union has no
  iMessage member, so the previous `imessage-handle` did not compile against a
  released host.
- Route registrations are disposed explicitly on deactivate.
- Tests: route registration (public router through `ctx.routes`, admin behind
  the session gate, disposal on close) and manifest ↔ public-path consistency.
