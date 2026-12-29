export type BlockType = 'h1' | 'h2' | 'text' | 'bullet' | 'todo' | 'quote' | 'divider'

export type Block = { id: string; type: BlockType; text: string; done?: boolean }

export const BLOCK_LABEL: Record<BlockType, string> = {
  h1: 'عنوان',
  h2: 'عنوان فرعي',
  text: 'نص',
  bullet: 'نقطة',
  todo: 'مهمة',
  quote: 'اقتباس',
  divider: 'فاصل',
}

export function parseBlocks(content: string): Block[] {
  if (!content) return []
  try {
    const parsed = JSON.parse(content) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((b): b is Block => !!b && typeof b === 'object' && typeof (b as Block).id === 'string')
      .map((b) => ({
        id: b.id,
        type: (b.type ?? 'text') as BlockType,
        text: typeof b.text === 'string' ? b.text : '',
        done: !!b.done,
      }))
  } catch {
    return []
  }
}

export function serializeBlocks(blocks: Block[]): string {
  return JSON.stringify(blocks)
}

export function plainText(blocks: Block[]): string {
  return blocks.map((b) => b.text).join(' ')
}

/** [[wiki links]] inside any block, in order, without duplicates. */
export function wikiLinks(blocks: Block[]): string[] {
  const out: string[] = []
  for (const block of blocks) {
    const re = /\[\[([^\]]{1,80})\]\]/g
    let match = re.exec(block.text)
    while (match) {
      const title = (match[1] ?? '').trim()
      if (title && !out.includes(title)) out.push(title)
      match = re.exec(block.text)
    }
  }
  return out
}

export type NoteIndex = { id: string; title: string }

export function resolveLinks(blocks: Block[], notes: NoteIndex[]): { title: string; id: string | null }[] {
  return wikiLinks(blocks).map((title) => ({
    title,
    id: notes.find((n) => n.title.trim() === title)?.id ?? null,
  }))
}

export function backlinks(noteId: string, noteTitle: string, notes: { id: string; title: string; content: string }[]): { id: string; title: string }[] {
  return notes
    .filter((n) => n.id !== noteId && wikiLinks(parseBlocks(n.content)).includes(noteTitle.trim()))
    .map((n) => ({ id: n.id, title: n.title }))
}

export function excerpt(content: string, max = 90): string {
  const text = plainText(parseBlocks(content)).replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max)}…` : text
}
