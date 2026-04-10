import QuotaBar from './QuotaBar'

const PARTY_COLORS = {
  'Campus United': 'rgb(173, 221, 230)',
  'Isla Vista Party': 'rgb(255, 192, 203)',
}
const DEFAULT_PARTY_COLOR = 'rgb(0, 255, 128)'
const WINNER_COLOR = 'rgb(255, 255, 0)'

function getPartyColor(party) {
  return PARTY_COLORS[party] || DEFAULT_PARTY_COLOR
}

export default function TabulationGrid({ candidates, raceState, maxWinners, fontSize }) {
  if (!candidates || candidates.length === 0) {
    return <p style={{ padding: '20px', color: '#999' }}>No candidate data available.</p>
  }

  const isComplete = raceState === 'COMPLETE'

  return (
    <table className="tabulation-grid" style={{ fontSize: `${fontSize}px` }}>
      <thead>
        <tr>
          <th>Candidate</th>
          <th>Party</th>
          <th>Status</th>
          <th>Score</th>
          <th>Quota Percentage</th>
        </tr>
      </thead>
      <tbody>
        {candidates.map((c, idx) => {
          const partyColor = getPartyColor(c.party)
          // Winner highlighting: top N rows get yellow on all columns except Party
          const isWinner = isComplete && idx < maxWinners

          return (
            <tr key={idx}>
              <td style={{ background: isWinner ? WINNER_COLOR : partyColor }}>
                {c.name}
              </td>
              <td style={{ background: partyColor }}>
                {c.party}
              </td>
              <td
                className="status-cell"
                style={{ background: isWinner ? WINNER_COLOR : partyColor }}
              >
                {c.status}
              </td>
              <td style={{ background: isWinner ? WINNER_COLOR : partyColor }}>
                {c.score}
              </td>
              <td
                className="quota-bar-cell"
                style={{ background: isWinner ? WINNER_COLOR : undefined }}
              >
                <QuotaBar quotaPct={c.quota_pct} status={c.status} />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
