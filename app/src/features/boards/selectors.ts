import type { BoardColumn, Project, Task, TaskStatus } from '../../data/db'

export type BoardTemplate = { id: string; name: string; columns: { title: string; status: TaskStatus; limit: number | null }[] }

export const TEMPLATES: BoardTemplate[] = [
  {
    id: 'project',
    name: 'مشروع',
    columns: [
      { title: 'قيد الانتظار', status: 'todo', limit: null },
      { title: 'شغال عليه', status: 'doing', limit: null },
      { title: 'خلص', status: 'done', limit: null },
    ],
  },
  {
    id: 'sprint',
    name: 'سبرنت',
    columns: [
      { title: 'الأساس', status: 'todo', limit: null },
      { title: 'السبرنت', status: 'doing', limit: 2 },
      { title: 'مراجعة', status: 'waiting', limit: null },
      { title: 'خلص', status: 'done', limit: null },
    ],
  },
  {
    id: 'content',
    name: 'محتوى',
    columns: [
      { title: 'أفكار', status: 'inbox', limit: null },
      { title: 'كتابة', status: 'doing', limit: null },
      { title: 'مستني النشر', status: 'waiting', limit: null },
      { title: 'اتنشر', status: 'done', limit: null },
    ],
  },
]

export function columnsFromTemplate(templateId: string, newId: () => string): BoardColumn[] {
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0]
  return (template?.columns ?? []).map((c) => ({
    id: newId(),
    title: c.title,
    status: c.status,
    limit: c.limit,
  }))
}

/** A board's cards, grouped by the column that owns each task status. */
export function groupBoard(project: Project, tasks: Task[]): { column: BoardColumn; cards: Task[] }[] {
  const used = new Set<string>()
  return project.columns.map((column) => {
    const cards = tasks
      .filter((t) => {
        if (t.projectId !== project.id) return false
        if (used.has(t.id)) return false
        if (column.status === 'done') return t.status === 'done' || t.status === 'archived'
        return t.status === column.status
      })
      .sort((a, b) => a.order - b.order)
    cards.forEach((c) => used.add(c.id))
    return { column, cards }
  })
}

/** Tasks in this project whose status has no column — they would otherwise vanish. */
export function orphans(project: Project, tasks: Task[]): Task[] {
  const statuses = new Set(project.columns.map((c) => c.status))
  return tasks.filter((t) => t.projectId === project.id && !statuses.has(t.status))
}

export function columnLoad(project: Project, tasks: Task[]): { id: string; count: number; over: boolean }[] {
  return groupBoard(project, tasks).map(({ column, cards }) => ({
    id: column.id,
    count: cards.length,
    over: column.limit !== null && cards.length > column.limit,
  }))
}
