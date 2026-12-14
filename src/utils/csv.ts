export type CsvValue = string | number | boolean | null | undefined

export function toCsv(headers: string[], rows: CsvValue[][]) {
  const cell = (v: CsvValue) => {
    let s = v == null ? '' : String(v)
    // Neutralise spreadsheet formula injection from user-supplied text.
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
}

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadCsv(filename: string, headers: string[], rows: CsvValue[][]) {
  downloadFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, '﻿' + toCsv(headers, rows), 'text/csv;charset=utf-8')
}
