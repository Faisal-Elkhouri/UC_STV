export default function RoundSelector({ totalRounds, selectedRound, onChange }) {
  return (
    <select
      value={selectedRound}
      onChange={e => onChange(e.target.value)}
    >
      <option value="latest">Latest Round</option>
      {Array.from({ length: totalRounds }, (_, i) => (
        <option key={i + 1} value={String(i + 1)}>
          Round {i + 1}
        </option>
      ))}
    </select>
  )
}
