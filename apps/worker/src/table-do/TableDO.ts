import { DurableObject } from 'cloudflare:workers';
import { EmoteLimiter, Table, TableError, type ServerMessage, type TableSettings, type TableState } from '@poker/table';
import type { Env } from '../env';
import { type Presence, isHandActive, nextAlarmAt, shouldExpire, shouldTick } from './alarms';
import { type Attachment, dispatch } from './dispatch';

/**
 * One Durable Object per table. Holds the authoritative game state, so hidden cards
 * never leave the server except in per-player views. Uses the WebSocket Hibernation
 * API: the object can be evicted while clients stay connected, so all state is
 * persisted after every change and timers use alarms (never setTimeout).
 */
export class TableDO extends DurableObject<Env> {
  private table: Table | null = null;
  /** Throttles emotes. Memory only: restarting the object at worst allows one extra burst. */
  private readonly emotes = new EmoteLimiter();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      const state = await ctx.storage.get<TableState>('state');
      if (state) this.table = new Table(state);
    });
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/init' && req.method === 'POST') {
      if (this.table) return new Response('exists', { status: 409 });
      const { settings, hostId, hostName } = (await req.json()) as {
        settings: TableSettings;
        hostId: string;
        hostName: string;
      };
      try {
        this.table = Table.create({ id: url.searchParams.get('id') ?? 'table', hostId, hostName, settings });
      } catch (e) {
        if (e instanceof TableError) return new Response(e.message, { status: 400 });
        throw e;
      }
      await this.persist();
      return new Response('ok');
    }

    if (url.pathname === '/info') {
      return this.table ? Response.json({ exists: true }) : new Response('no such table', { status: 404 });
    }

    if (url.pathname === '/ws') {
      if (!this.table) return new Response('no such table', { status: 404 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const playerId = req.headers.get('x-player-id');
      const name = req.headers.get('x-player-name');
      if (!playerId || !name) return new Response('unauthorized', { status: 401 });

      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ playerId, name } satisfies Attachment);
      // The name on the account may have changed since this player sat down.
      this.table.connect(playerId, name, Date.now());
      await this.persist();
      this.broadcast();
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!this.table || !who) return;
    const outcome = dispatch(this.table, who, data, Date.now(), this.emotes);
    if (outcome.kind === 'reply') {
      ws.send(JSON.stringify(outcome.message));
      return;
    }
    if (outcome.kind === 'relay') {
      this.relay(outcome.message);
      return;
    }
    await this.persist();
    this.broadcast();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.onDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.onDisconnect(ws);
  }

  private async onDisconnect(ws: WebSocket): Promise<void> {
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!this.table || !who) return;
    const stillOpen = this.ctx
      .getWebSockets()
      .some((s) => s !== ws && (s.deserializeAttachment() as Attachment | null)?.playerId === who.playerId);
    if (!stillOpen) this.table.setConnected(who.playerId, false, Date.now());
    await this.persist();
    this.broadcast();
  }

  async alarm(): Promise<void> {
    const table = this.table;
    if (!table) return;
    const now = Date.now();
    const presence = this.presence();
    if (shouldTick(presence) && table.tick(now)) {
      await this.persist();
      this.broadcast();
      return;
    }
    const last = (await this.ctx.storage.get<number>('lastActivity')) ?? now;
    if (shouldExpire(presence, last, now)) {
      await this.ctx.storage.deleteAll();
      this.table = null;
      return;
    }
    await this.schedule();
  }

  private presence(): Presence {
    return {
      anyone: this.ctx.getWebSockets().length > 0,
      handActive: !!this.table && isHandActive(this.table.state),
    };
  }

  private async persist(): Promise<void> {
    if (!this.table) return;
    await this.ctx.storage.put({ state: this.table.state, lastActivity: Date.now() });
    await this.schedule();
  }

  private async schedule(): Promise<void> {
    await this.ctx.storage.setAlarm(nextAlarmAt(this.table?.nextWakeup() ?? null, this.presence(), Date.now()));
  }

  /** Sends the same message to every socket, without touching the saved table. */
  private relay(message: ServerMessage): void {
    const text = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(text);
      } catch {
        /* socket already closing */
      }
    }
  }

  private broadcast(): void {
    const table = this.table;
    if (!table) return;
    for (const ws of this.ctx.getWebSockets()) {
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who) continue;
      const msg: ServerMessage = { t: 'state', view: table.viewFor(who.playerId), now: Date.now() };
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        /* socket already closing */
      }
    }
  }
}
