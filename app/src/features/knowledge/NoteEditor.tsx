import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Trash } from '@phosphor-icons/react/dist/csr/Trash'
import { db, type Page } from '../../data/db'
import { Btn, Chip, Sheet, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { backlinks, BLOCK_LABEL, parseBlocks, resolveLinks, serializeBlocks, type Block, type BlockType } from './blocks'

const TYPES: BlockType[] = ['text', 'h1', 'h2', 'bullet', 'todo', 'quote', 'divider']

export function NoteEditor({ noteId, onClose }: { noteId: string; onClose: () => void }) {
  const note = useLiveQuery(() => db.pages.get(noteId), [noteId], undefined)
  const all = useLiveQuery(() => db.pages.toArray(), [], [])
  const [title, setTitle] = useState('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [loaded, setLoaded] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const saveTimer = useRef<number | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (!note || loaded) return
    setTitle(note.title)
    const parsed = parseBlocks(note.content)
    const next: Block[] = parsed.length ? parsed : [{ id: newId(), type: 'text' as BlockType, text: '' }]
    setBlocks(next)
    setLoaded(true)
    // a fresh note already has its title: land the caret in the first line of the body
    window.setTimeout(() => {
      document.querySelector<HTMLTextAreaElement>('[data-block]')?.focus()
    }, 120)
  }, [note, loaded])

  const persist = (nextTitle: string, nextBlocks: Block[]) => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void db.pages.update(noteId, {
        title: nextTitle.trim() || 'من غير عنوان',
        content: serializeBlocks(nextBlocks),
        updatedAt: new Date().toISOString(),
      })
    }, 350)
  }

  const setBlock = (id: string, patch: Partial<Block>) => {
    const next = blocks.map((b) => (b.id === id ? { ...b, ...patch } : b))
    setBlocks(next)
    persist(title, next)
  }

  const addBlockAfter = (id: string, type: BlockType = 'text') => {
    const idx = blocks.findIndex((b) => b.id === id)
    const block: Block = { id: newId(), type, text: '' }
    const next = [...blocks.slice(0, idx + 1), block, ...blocks.slice(idx + 1)]
    setBlocks(next)
    setActiveId(block.id)
    persist(title, next)
    window.setTimeout(() => {
      const el = document.querySelector<HTMLTextAreaElement>(`[data-block="${block.id}"]`)
      el?.focus()
    }, 30)
  }

  const removeBlock = (id: string) => {
    if (blocks.length === 1) return
    const idx = blocks.findIndex((b) => b.id === id)
    const next = blocks.filter((b) => b.id !== id)
    setBlocks(next)
    persist(title, next)
    const prev = next[Math.max(0, idx - 1)]
    if (prev) {
      window.setTimeout(() => {
        document.querySelector<HTMLTextAreaElement>(`[data-block="${prev.id}"]`)?.focus()
      }, 30)
    }
  }

  const notes = useMemo(() => all.map((n) => ({ id: n.id, title: n.title, content: n.content })), [all])
  const links = useMemo(() => resolveLinks(blocks, notes), [blocks, notes])
  const back = useMemo(() => (note ? backlinks(note.id, title, notes) : []), [note, title, notes])

  const active = blocks.find((b) => b.id === activeId) ?? null

  return (
    <Sheet
      open
      onClose={onClose}
      title="الملاحظة"
      footer={
        <div className="fw-stack fw-gap-2">
          <div className="fw-chips">
            {TYPES.map((t) => (
              <Chip
                key={t}
                sm
                on={active?.type === t}
                onClick={() => {
                  if (!active) return
                  if (t === 'divider') {
                    const next = blocks.map((b) => (b.id === active.id ? { ...b, type: t, text: '' } : b))
                    setBlocks(next)
                    persist(title, next)
                    return
                  }
                  setBlock(active.id, { type: t })
                }}
              >
                {BLOCK_LABEL[t]}
              </Chip>
            ))}
          </div>
          <Btn
            variant="danger"
            block
            onClick={() => {
              void db.pages.delete(noteId).then(() => {
                onClose()
                toast('الملاحظة اتمسحت')
              })
            }}
          >
            <Trash size={18} weight="bold" />
            امسح الملاحظة
          </Btn>
        </div>
      }
    >
      <input
        className="fw-note-title-input"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          persist(e.target.value, blocks)
        }}
        placeholder="عنوان الملاحظة"
        aria-label="عنوان الملاحظة"
      />

      <div className="fw-blocks">
        {blocks.map((block) => (
          <div key={block.id} className={`fw-block fw-block--${block.type}`}>
            {block.type === 'divider' ? (
              <hr className="fw-hr" />
            ) : (
              <>
                {block.type === 'bullet' ? <span className="fw-block__bullet" aria-hidden="true" /> : null}
                {block.type === 'todo' ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={!!block.done}
                    className="fw-check fw-check--sm"
                    onClick={() => setBlock(block.id, { done: !block.done })}
                    aria-label="تم"
                  >
                    <span style={{ opacity: block.done ? 1 : 0 }}>✓</span>
                  </button>
                ) : null}
                <textarea
                  data-block={block.id}
                  className={`fw-block__text ${block.done ? 'is-done' : ''}`}
                  value={block.text}
                  rows={1}
                  onFocus={() => setActiveId(block.id)}
                  onChange={(e) => {
                    setBlock(block.id, { text: e.target.value })
                    const el = e.target as HTMLTextAreaElement
                    el.style.height = 'auto'
                    el.style.height = `${el.scrollHeight}px`
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      addBlockAfter(block.id, block.type === 'h1' || block.type === 'h2' ? 'text' : block.type)
                    }
                    if (e.key === 'Backspace' && block.text === '') {
                      e.preventDefault()
                      removeBlock(block.id)
                    }
                  }}
                  placeholder={block.type === 'text' ? 'اكتب…' : ''}
                />
              </>
            )}
          </div>
        ))}
      </div>

      <button type="button" className="fw-block-add" onClick={() => addBlockAfter(blocks[blocks.length - 1]?.id ?? '', 'text')}>
        <Plus /> أضف سطر
      </button>

      {links.length > 0 ? (
        <section className="fw-section">
          <div className="fw-section-head">
            <h2 className="fw-lead">مربوطة بـ</h2>
          </div>
          <div className="fw-chips fw-chips--wrap">
            {links.map((l) => (
              <Chip key={l.title} as="span" sm>
                {l.id ? l.title : `${l.title} — مش موجودة`}
              </Chip>
            ))}
          </div>
        </section>
      ) : null}

      {back.length > 0 ? (
        <section className="fw-section">
          <div className="fw-section-head">
            <h2 className="fw-lead">بتشاور عليها</h2>
          </div>
          <div className="fw-chips fw-chips--wrap">
            {back.map((b) => (
              <Chip key={b.id} as="span" sm>
                {b.title}
              </Chip>
            ))}
          </div>
        </section>
      ) : null}
    </Sheet>
  )
}

function Plus() {
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export type { Page }
