export function orphanReceipts(data, now = Date.now()) {
  const rows = JSON.stringify(data.tables)
  return data.files.filter(
    (f) => f.bucket === 'receipts' && now - Date.parse(f.created_at) > 24 * 3600_000 && !rows.includes(f.path),
  )
}
