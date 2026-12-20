/** The tools of the trainer. `open` ones can be used now; the rest are listed so players know what is coming. */
export const TOOLS = [
  { id: 'math', state: 'open' },
  { id: 'equity', state: 'open' },
  { id: 'pushfold', state: 'open' },
  { id: 'ranges', state: 'soon' },
  { id: 'drills', state: 'open' },
  { id: 'import', state: 'soon' },
] as const;

export type ToolId = (typeof TOOLS)[number]['id'];

/** Whether a tool exists and has a page of its own. */
export const isOpenTool = (id: string): id is ToolId => TOOLS.some((tool) => tool.id === id && tool.state === 'open');
