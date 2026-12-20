import type { ClientMessage } from '@poker/table';

/** Sends one message to the table's server. */
export type Send = (message: ClientMessage) => void;
