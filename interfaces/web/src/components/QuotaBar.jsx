export default function QuotaBar({ quotaPct, status }) {
  const widthPct = Math.min(100, Math.abs(quotaPct) * 100)
  const statusClass = `status-${status.toLowerCase()}`

  return (
    <div className="quota-bar">
      <div
        className={`quota-bar-fill ${statusClass}`}
        style={{ width: `${widthPct}%` }}
      />
    </div>
  )
}
