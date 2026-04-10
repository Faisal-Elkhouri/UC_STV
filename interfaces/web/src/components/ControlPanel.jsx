export default function ControlPanel({ raceState, droop_quota, onCompleteRound, onCompleteRace, loading }) {
  const isComplete = raceState === 'COMPLETE'

  return (
    <div className="control-panel">
      <span className="quota-label">
        Droop Quota: {droop_quota ?? '—'}
      </span>
      <button
        className="btn-action"
        onClick={onCompleteRound}
        disabled={isComplete || loading}
      >
        {loading ? 'Processing...' : 'Complete Round'}
      </button>
      <button
        className="btn-action"
        onClick={onCompleteRace}
        disabled={isComplete || loading}
      >
        {loading ? 'Processing...' : 'Complete Race'}
      </button>
    </div>
  )
}
