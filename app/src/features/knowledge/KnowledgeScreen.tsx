import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { db, type Page } from '../../data/db'
import { Btn, Card, Chip, Empty, Sheet, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { fmtDayRelative } from '../../lib/date'
import { excerpt } from './blocks'
import { NoteEditor } from './NoteEditor'

export function KnowledgeScreen() {
  const notes = useLiveQuery(() => db.pages.toArray(), [], [])
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const { toast } = useToast()

  const folders = notes.filter((n) => n.parentId === null && n.title.startsWith('📁'))
  const visible = useMemo(() => {
    const q = query.trim()
    return notes
      .filter((n) => !n.title.startsWith('📁'))
      .filter((n) => (folder === null ? true : n.parentId === folder))
      .filter((n) => (q ? n.title.includes(q) || excerpt(n.content, 5000).includes(q) : true))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      })
  }, [notes, query, folder])

  const create = async (parentId: string | null = null) => {
    const value = title.trim() || 'ملاحظة جديدة'
    const ts = new Date().toISOString()
    const page: Page = {
      id: newId(),
      title: value,
      content: '[]',
      parentId,
      tags: [],
      pinned: false,
      createdAt: ts,
      updatedAt: ts,
    }
    await db.pages.put(page)
    setTitle('')
    setCreateOpen(false)
    setEditing(page.id)
    toast('الملاحظة اتفتحت')
  }

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">المعرفة</div>
            <h1 className="fw-display">
              <span className="fw-num">{visible.length}</span> ملاحظة
            </h1>
          </div>
          <Btn variant="primary" className="fw-btn--icon" onClick={() => setCreateOpen(true)} ariaLabel="ملاحظة جديدة">
            <Plus size={20} weight="bold" />
          </Btn>
        </div>

        <div className="fw-search" style={{ marginTop: 16 }}>
          <MagnifyingGlass size={18} />
          <input
            className="fw-search__input"
            placeholder="دوّر في ملاحظاتك"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="بحث في الملاحظات"
          />
        </div>

        {folders.length > 0 ? (
          <div className="fw-chips" style={{ marginTop: 12 }}>
            <Chip on={folder === null} onClick={() => setFolder(null)}>
              الكل
            </Chip>
            {folders.map((f) => (
              <Chip key={f.id} on={folder === f.id} onClick={() => setFolder(f.id)}>
                {f.title.replace('📁', '').trim()}
              </Chip>
            ))}
          </div>
        ) : null}
      </header>

      {visible.length === 0 ? (
        <Empty
          title={query ? 'مفيش نتيجة' : 'مفيش ملاحظات لسه'}
          body={
            query
              ? 'جرّب كلمة تانية، أو ابدأ ملاحظة جديدة بالموضوع ده.'
              : 'أي فكرة أو مرجع أو سكريبت — اكتبه هنا وربطه بملاحظات تانية بـ[[اسم الملاحظة]].'
          }
          action={
            !query ? (
              <Btn variant="primary" onClick={() => setCreateOpen(true)}>
                <Plus size={18} weight="bold" />
                ابدأ ملاحظة
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <div className="fw-stack fw-gap-2">
          {visible.map((note, idx) => (
            <Card key={note.id} i={idx} tight className="fw-note">
              <button type="button" className="fw-note__main" onClick={() => setEditing(note.id)}>
                <div className="fw-note__title">
                  {note.pinned ? <span className="fw-note__pin" aria-label="مثبتة" /> : null}
                  {note.title}
                </div>
                <div className="fw-note__excerpt">{excerpt(note.content) || 'فاضية — اضغط واكتب'}</div>
                <div className="fw-micro" style={{ marginTop: 6 }}>
                  {fmtDayRelative(new Date(note.updatedAt), new Date())}
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="ملاحظة جديدة"
        footer={
          <Btn variant="primary" block lg onClick={() => create(folder)}>
            ابدأ الكتابة
          </Btn>
        }
      >
        <label className="fw-label" htmlFor="n-title">
          العنوان
        </label>
        <input
          id="n-title"
          className="fw-field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: أفكار إعلان GTC"
          onKeyDown={(e) => {
            if (e.key === 'Enter') void create(folder)
          }}
        />
        <p className="fw-micro" style={{ marginTop: 10 }}>
          {folder ? 'هتتضاف جوه المجلد المفتوح.' : 'هتتضاف في الجذر.'}
        </p>
      </Sheet>

      {editing ? <NoteEditor noteId={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  )
}
