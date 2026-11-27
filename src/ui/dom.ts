/** Mini-fabrique d'éléments : h('div.classe#id', { attr }, enfants…). */
type Enfant = Node | string | null | undefined | false;
type Attrs = { [k: string]: unknown; html?: string; on?: { [evt: string]: (e: Event) => void } };

export function h<K extends keyof HTMLElementTagNameMap = 'div'>(sel: string, attrs: Attrs = {}, ...enfants: Enfant[]): HTMLElementTagNameMap[K] {
  const [tagEtClasses, id] = sel.split('#') as [string, string | undefined];
  const [tag, ...classes] = tagEtClasses.split('.');
  const el = document.createElement(tag || 'div') as HTMLElementTagNameMap[K];
  if (classes.length) el.className = classes.join(' ');
  if (id) el.id = id;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'html') el.innerHTML = String(v);
    else if (k === 'on') for (const [evt, f] of Object.entries(v as Record<string, (e: Event) => void>)) el.addEventListener(evt, f);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, String(v));
  }
  for (const e of enfants) if (e !== null && e !== undefined && e !== false) el.append(e);
  return el;
}

export function vider(el: Element): void {
  while (el.firstChild) el.firstChild.remove();
}

export const attendre = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
