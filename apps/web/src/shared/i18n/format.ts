/**
 * Message text with placeholders, in the ICU MessageFormat syntax translators and tools already know:
 *
 *   Hello {name}
 *   {count, plural, =0 {No cards} one {# card} other {# cards}}
 *   {role, select, host {Host} other {Player}}
 *   {chips, number}            (grouped for the language: 1,200 or 1 200)
 *
 * Only these four forms are supported. An apostrophe is literal, except that `''` is one apostrophe and `'{'` or `'}'`
 * is a brace as text. A placeholder with no value is left as it was written, so a mistake is visible, not a crash.
 */
export type Params = Readonly<Record<string, string | number>>;

type Node =
  | { kind: 'text'; text: string }
  | { kind: 'arg'; name: string }
  | { kind: 'number'; name: string }
  | { kind: 'pound' }
  | { kind: 'choice'; name: string; type: 'plural' | 'select'; cases: Record<string, Node[]> };

const cache = new Map<string, Node[]>();

/** Parses one template. `inPlural` makes `#` mean "the number" inside a plural branch. */
class Parser {
  private i = 0;
  constructor(private readonly src: string) {}

  parse(inPlural = false, untilBrace = false): Node[] {
    const out: Node[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push({ kind: 'text', text });
      text = '';
    };
    while (this.i < this.src.length) {
      const ch = this.src[this.i]!;
      if (ch === "'") {
        const next = this.src[this.i + 1];
        if (next === "'") {
          text += "'";
          this.i += 2;
        } else if (next === '{' || next === '}') {
          text += next;
          this.i += 2;
          this.skipClosingQuote();
        } else {
          text += ch;
          this.i++;
        }
      } else if (ch === '{') {
        flush();
        out.push(this.placeholder(inPlural));
      } else if (ch === '}' && untilBrace) {
        break;
      } else if (ch === '#' && inPlural) {
        flush();
        out.push({ kind: 'pound' });
        this.i++;
      } else {
        text += ch;
        this.i++;
      }
    }
    flush();
    return out;
  }

  /** After `'{` the quote usually closes right after: `'{'`. */
  private skipClosingQuote() {
    if (this.src[this.i] === "'") this.i++;
  }

  private placeholder(inPlural: boolean): Node {
    this.i++; // {
    const head = this.readUntil(/[,}]/);
    const name = head.trim();
    if (this.src[this.i] === '}') {
      this.i++;
      return { kind: 'arg', name };
    }
    this.i++; // ,
    const type = this.readUntil(/[,}]/).trim();
    if (type === 'number' && this.src[this.i] === '}') {
      this.i++;
      return { kind: 'number', name };
    }
    if ((type !== 'plural' && type !== 'select') || this.src[this.i] !== ',')
      throw new Error(`bad message: ${this.src}`);
    this.i++;
    const cases: Record<string, Node[]> = {};
    for (;;) {
      this.skipSpaces();
      if (this.src[this.i] === '}') break;
      const key = this.readUntil(/[\s{]/);
      this.skipSpaces();
      if (!key || this.src[this.i] !== '{') throw new Error(`bad message: ${this.src}`);
      this.i++;
      cases[key] = this.parse(type === 'plural' || inPlural, true);
      if (this.src[this.i] !== '}') throw new Error(`bad message: ${this.src}`);
      this.i++;
    }
    this.i++; // }
    if (!('other' in cases)) throw new Error(`message needs an "other" case: ${this.src}`);
    return { kind: 'choice', name, type, cases };
  }

  private readUntil(stop: RegExp): string {
    const start = this.i;
    while (this.i < this.src.length && !stop.test(this.src[this.i]!)) this.i++;
    return this.src.slice(start, this.i);
  }

  private skipSpaces() {
    while (this.i < this.src.length && /\s/.test(this.src[this.i]!)) this.i++;
  }
}

const compile = (template: string): Node[] => {
  let nodes = cache.get(template);
  if (!nodes) cache.set(template, (nodes = new Parser(template).parse()));
  return nodes;
};

function render(nodes: Node[], params: Params, locale: string, count: number | null): string {
  let out = '';
  for (const n of nodes) {
    if (n.kind === 'text') out += n.text;
    else if (n.kind === 'pound') out += new Intl.NumberFormat(locale).format(count ?? 0);
    else if (n.kind === 'arg') out += n.name in params ? String(params[n.name]) : `{${n.name}}`;
    else if (n.kind === 'number')
      out += n.name in params ? new Intl.NumberFormat(locale).format(Number(params[n.name])) : `{${n.name}}`;
    else {
      const value = params[n.name];
      if (value === undefined) {
        out += `{${n.name}}`;
        continue;
      }
      let branch: Node[] | undefined;
      if (n.type === 'select') branch = n.cases[String(value)];
      else {
        const num = Number(value);
        branch = n.cases[`=${num}`] ?? n.cases[new Intl.PluralRules(locale).select(num)];
      }
      out += render(branch ?? n.cases.other!, params, locale, n.type === 'plural' ? Number(value) : count);
    }
  }
  return out;
}

/** Fills a template in. */
export function format(template: string, params: Params = {}, locale = 'en'): string {
  return render(compile(template), params, locale, null);
}

/** The placeholder names a template uses, for checking that translations agree with the original. */
export function placeholders(template: string): string[] {
  const names = new Set<string>();
  const visit = (nodes: Node[]) => {
    for (const n of nodes) {
      if (n.kind === 'arg' || n.kind === 'number') names.add(n.name);
      if (n.kind === 'choice') {
        names.add(n.name);
        Object.values(n.cases).forEach(visit);
      }
    }
  };
  visit(compile(template));
  return [...names].sort();
}
