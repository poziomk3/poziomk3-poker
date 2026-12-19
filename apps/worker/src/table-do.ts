import { DurableObject } from 'cloudflare:workers';
import { Table, TableError, type ClientMessage, type ServerMessage, type TableSettings, type TableState } from '@poker/table';
import type { Env } from './env';

interface Attachment {
  playerId: string;
  name: string;
}

/** Idle tables (no sockets, nothing scheduled) are deleted after this long. */
const EXPIRE_MS = 6 * 60 * 60 * 1000;

/**
 * One Durable Object per table. Holds the authoritative game state, so hidden cards
 * never leave the server except in per-player views. Uses the WebSocket Hibernation
 * API: the object can be evicted while clients stay connected, so all state is
 * persisted after every change and timers use alarms (never setTimeout).
 */
export class TableDO extends DurableObject<Env> {
  private table: Table | null = null;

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
      const { settings, hostId, hostName } = (await req.json()) as { settings: TableSettings; hostId: string; hostName: string };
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
      this.table.setConnected(playerId, true);
      await this.persist();
      this.broadcast();
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const table = this.table;
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!table || !who) return;
    try {
      if (typeof data !== 'string' || data.length > 2000) throw new TableError('bad message');
      const msg = JSON.parse(data) as ClientMessage;
      const now = Date.now();
      switch (msg.t) {
        case 'join':
          table.join(who.playerId, typeof msg.name === 'string' && msg.name ? msg.name : who.name, now, msg.seat);
          break;
        case 'start':
          table.startGame(who.playerId, now);
          break;
        case 'action':
          table.act(who.playerId, msg.action, now);
          break;
        case 'rebuy':
          table.rebuy(who.playerId, now);
          break;
        case 'leave':
          table.leave(who.playerId, now);
          break;
        case 'settings':
          table.updateSettings(who.playerId, msg.settings, now);
          break;
        case 'kick':
          table.kick(who.playerId, msg.seat, now);
          break;
        case 'show':
          table.showCards(who.playerId, Array.isArray(msg.cards) ? msg.cards.filter((n) => Number.isInteger(n)) : []);
          break;
        case 'review':
          ws.send(JSON.stringify({ t: 'review', data: table.reviewDataFor(who.playerId) } satisfies ServerMessage));
          return;
        case 'history':
          ws.send(JSON.stringify({ t: 'history', hands: table.historyFor(who.playerId) } satisfies ServerMessage));
          return;
        default:
          throw new TableError('unknown message');
      }
      await this.persist();
      this.broadcast();
    } catch (e) {
      const message = e instanceof TableError ? e.message : 'invalid request';
      ws.send(JSON.stringify({ t: 'error', message } satisfies ServerMessage));
    }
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
    const stillOpen = this.ctx.getWebSockets().some((s) => s !== ws && (s.deserializeAttachment() as Attachment | null)?.playerId === who.playerId);
    if (!stillOpen) this.table.setConnected(who.playerId, false);
    await this.persist();
    this.broadcast();
  }

  async alarm(): Promise<void> {
    const table = this.table;
    if (!table) return;
    const now = Date.now();
    const anyone = this.ctx.getWebSockets().length > 0;
    const handActive = table.state.hand !== null && table.state.hand.street !== 'complete';
    // With nobody connected, let a running hand finish but do not start new ones.
    if (anyone || handActive) {
      if (table.tick(now)) {
        await this.persist();
        this.broadcast();
        return;
      }
    }
    const last = (await this.ctx.storage.get<number>('lastActivity')) ?? now;
    if (!anyone && !handActive && now - last >= EXPIRE_MS) {
      await this.ctx.storage.deleteAll();
      this.table = null;
      return;
    }
    await this.schedule();
  }

  private async persist(): Promise<void> {
    if (!this.table) return;
    await this.ctx.storage.put({ state: this.table.state, lastActivity: Date.now() });
    await this.schedule();
  }

  private async schedule(): Promise<void> {
    const wake = this.table?.nextWakeup() ?? null;
    const anyone = this.ctx.getWebSockets().length > 0;
    const handActive = !!this.table?.state.hand && this.table.state.hand.street !== 'complete';
    // Paused tables (nobody connected) only need an expiry check, not a game tick.
    const t = wake !== null && (anyone || handActive) ? wake : Date.now() + EXPIRE_MS;
    await this.ctx.storage.setAlarm(Math.max(t, Date.now() + 50));
  }

  private broadcast(): void {
    const table = this.table;
    if (!table) return;
    for (const ws of this.ctx.getWebSockets()) {
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who) continue;
      const msg: ServerMessage = { t: 'state', view: table.viewFor(who.playerId) };
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        /* socket already closing */
      }
    }
  }
}
