export default function RaceSelector({ races, selectedRaceId, onChange }) {
  const sorted = [...races].sort((a, b) => {
    const orderA = a.extended_data?.display_order ?? 999
    const orderB = b.extended_data?.display_order ?? 999
    return orderA - orderB
  })

  return (
    <select
      value={selectedRaceId || ''}
      onChange={e => onChange(e.target.value)}
    >
      {sorted.map(race => (
        <option key={race.id} value={race.id}>
          {race.position}
        </option>
      ))}
    </select>
  )
}
