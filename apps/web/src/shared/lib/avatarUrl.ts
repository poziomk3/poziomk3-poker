/** Where a player's picture comes from. Only Google players can have one saved; everyone else gets a generated one. */
export const avatarUrl = (playerId: string, version?: number): string | null =>
  playerId.startsWith('google:')
    ? `/api/avatar/${encodeURIComponent(playerId)}${version ? `?v=${version}` : ''}`
    : null;
