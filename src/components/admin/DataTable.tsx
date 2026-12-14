import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState, Pagination } from '@/components/ui'
import { downloadCsv, type CsvValue } from '@/utils/csv'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  /** Enables sorting and supplies the CSV value. */
  value?: (row: T) => string | number
  align?: 'right' | 'center'
}

interface Props<T> {
  rows: T[]
  columns: Column<T>[]
  rowId: (row: T) => string
  /** Text matched by the search box. */
  search?: (row: T) => string
  searchPlaceholder?: string
  filters?: ReactNode
  exportName?: string
  bulk?: (ids: string[], clear: () => void) => ReactNode
  pageSize?: number
  emptyText?: string
}

export function DataTable<T>({ rows, columns, rowId, search, searchPlaceholder = 'Search…', filters, exportName, bulk, pageSize = 10, emptyText = 'Nothing matches the current filters.' }: Props<T>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])

  const q = query.trim().toLowerCase()
  let list = q && search ? rows.filter((r) => search(r).toLowerCase().includes(q)) : rows
  const sorter = sort && columns.find((c) => c.key === sort.key)?.value
  if (sorter) {
    list = [...list].sort((a, b) => {
      const x = sorter(a)
      const y = sorter(b)
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir
    })
  }
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const current = Math.min(page, pages)
  const shown = list.slice((current - 1) * pageSize, current * pageSize)
  const live = selected.filter((id) => list.some((r) => rowId(r) === id))
  const pageIds = shown.map(rowId)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => live.includes(id))

  function exportCsv() {
    const usable = columns.filter((c) => c.value)
    const source = live.length ? list.filter((r) => live.includes(rowId(r))) : list
    downloadCsv(`${exportName}-${new Date().toISOString().slice(0, 10)}`, usable.map((c) => c.header), source.map((r) => usable.map((c) => c.value!(r) as CsvValue)))
    toast.success(`Exported ${source.length} row(s)`)
  }

  return (
    <div className="card min-w-0 overflow-hidden">
      {(search || filters || exportName) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          {search && (
            <div className="relative min-w-0 flex-1 basis-56">
              <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input className="input min-h-10 pl-9" type="search" aria-label="Search table" placeholder={searchPlaceholder} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
            </div>
          )}
          {filters}
          {exportName && (
            <button className="btn btn-outline btn-sm ml-auto" onClick={exportCsv} disabled={!list.length}>
              <Download size={14} /> Export CSV
            </button>
          )}
        </div>
      )}
      {bulk && live.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-blue-50 px-4 py-2 text-sm">
          <strong>{live.length} selected</strong>
          {bulk(live, () => setSelected([]))}
          <button className="link" onClick={() => setSelected([])}>
            Clear
          </button>
        </div>
      )}
      {list.length === 0 ? (
        <EmptyState title="No records" text={emptyText} />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                {bulk && (
                  <th className="w-10">
                    <input type="checkbox" aria-label="Select all on this page" checked={allOnPage} onChange={() => setSelected(allOnPage ? live.filter((id) => !pageIds.includes(id)) : [...new Set([...live, ...pageIds])])} />
                  </th>
                )}
                {columns.map((c) => (
                  <th key={c.key} className={c.align === 'right' ? '!text-right' : c.align === 'center' ? '!text-center' : ''} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                    {c.value ? (
                      <button className="inline-flex items-center gap-1 font-bold uppercase" onClick={() => setSort(sort?.key === c.key ? { key: c.key, dir: sort.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 })}>
                        {c.header}
                        {sort?.key === c.key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => {
                const id = rowId(row)
                return (
                  <tr key={id} className={live.includes(id) ? 'bg-blue-50/50' : 'hover:bg-mist/60'}>
                    {bulk && (
                      <td>
                        <input type="checkbox" aria-label={`Select row ${id}`} checked={live.includes(id)} onChange={() => setSelected(live.includes(id) ? live.filter((x) => x !== id) : [...live, id])} />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.key} className={c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''}>
                        {c.cell(row)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {list.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-muted">
          <span>
            {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, list.length)} of {list.length}
          </span>
          <Pagination page={current} pages={pages} onChange={setPage} />
        </div>
      )}
    </div>
  )
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[] }) {
  return (
    <select className="input min-h-10 w-auto max-w-52 py-1" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: All</option>
      {options.map((o) => {
        const x = typeof o === 'string' ? { value: o, label: o } : o
        return (
          <option key={x.value} value={x.value}>
            {x.label}
          </option>
        )
      })}
    </select>
  )
}
