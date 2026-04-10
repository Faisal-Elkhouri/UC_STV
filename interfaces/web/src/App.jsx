import { useState, useCallback } from 'react'
import FileUploadForm from './components/FileUploadForm'
import RaceSelector from './components/RaceSelector'
import RoundSelector from './components/RoundSelector'
import TabulationGrid from './components/TabulationGrid'
import ControlPanel from './components/ControlPanel'
import AboutDialog from './components/AboutDialog'
import * as api from './api'

export default function App() {
  const [view, setView] = useState('setup') // 'setup' | 'main'
  const [sessionId, setSessionId] = useState(null)
  const [races, setRaces] = useState([])
  const [selectedRaceId, setSelectedRaceId] = useState(null)
  const [roundData, setRoundData] = useState(null)
  const [selectedRound, setSelectedRound] = useState('latest')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showAbout, setShowAbout] = useState(false)
  const [fontSize, setFontSize] = useState(14)

  const handleElectionCreated = useCallback(async (data) => {
    setSessionId(data.session_id)
    setRaces(data.races)
    setError(null)

    // Select the first race and load its data
    if (data.races.length > 0) {
      const sortedRaces = [...data.races].sort((a, b) => {
        const orderA = a.extended_data?.display_order ?? 999
        const orderB = b.extended_data?.display_order ?? 999
        return orderA - orderB
      })
      const firstRace = sortedRaces[0]
      setSelectedRaceId(firstRace.id)
      setSelectedRound('latest')

      try {
        const rd = await api.getLatestRound(data.session_id, firstRace.id)
        setRoundData(rd)
      } catch (e) {
        setError(e.message)
      }
    }

    setView('main')
  }, [])

  const fetchRoundData = useCallback(async (raceId, roundNum) => {
    if (!sessionId || !raceId) return
    setLoading(true)
    setError(null)
    try {
      const rd = await api.getRoundData(sessionId, raceId, roundNum)
      setRoundData(rd)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  const handleRaceChange = useCallback((raceId) => {
    setSelectedRaceId(raceId)
    setSelectedRound('latest')
    fetchRoundData(raceId, 'latest')
  }, [fetchRoundData])

  const handleRoundChange = useCallback((roundNum) => {
    setSelectedRound(roundNum)
    fetchRoundData(selectedRaceId, roundNum)
  }, [selectedRaceId, fetchRoundData])

  const refreshAfterAction = useCallback(async (actionResult) => {
    setRoundData(actionResult)
    // Refresh race list to update states
    try {
      const racesData = await api.getRaces(sessionId)
      setRaces(racesData.races)
      setSelectedRound('latest')
    } catch (e) {
      // Non-critical: race list refresh failed
    }
  }, [sessionId])

  const handleCompleteRound = useCallback(async () => {
    if (!sessionId || !selectedRaceId) return
    setLoading(true)
    setError(null)
    try {
      const result = await api.completeRound(sessionId, selectedRaceId)
      await refreshAfterAction(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [sessionId, selectedRaceId, refreshAfterAction])

  const handleCompleteRace = useCallback(async () => {
    if (!sessionId || !selectedRaceId) return
    setLoading(true)
    setError(null)
    try {
      const result = await api.completeRace(sessionId, selectedRaceId)
      await refreshAfterAction(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [sessionId, selectedRaceId, refreshAfterAction])

  const handleNewElection = useCallback(() => {
    if (sessionId) {
      api.deleteElection(sessionId).catch(() => {})
    }
    setView('setup')
    setSessionId(null)
    setRaces([])
    setSelectedRaceId(null)
    setRoundData(null)
    setError(null)
  }, [sessionId])

  if (view === 'setup') {
    return (
      <div className="app">
        <div className="app-header">
          <h1>UCSB AS Election Tabulator</h1>
          <button onClick={() => setShowAbout(true)}>About</button>
        </div>
        <FileUploadForm onCreated={handleElectionCreated} />
        {showAbout && <AboutDialog onClose={() => setShowAbout(false)} />}
      </div>
    )
  }

  const currentRace = races.find(r => r.id === selectedRaceId)

  return (
    <div className="app">
      <div className="app-header">
        <h1>UCSB AS Election Tabulator</h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={handleNewElection}>New Election</button>
          <button onClick={() => setShowAbout(true)}>About</button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="main-view">
        <div className="controls-bar">
          <div>
            <label>Race:</label>
            <RaceSelector
              races={races}
              selectedRaceId={selectedRaceId}
              onChange={handleRaceChange}
            />
          </div>
          <div>
            <label>Round:</label>
            <RoundSelector
              totalRounds={roundData?.total_rounds || 0}
              selectedRound={selectedRound}
              onChange={handleRoundChange}
            />
          </div>
          <div className="font-size-control">
            <label>Font Size:</label>
            <input
              type="number"
              min="10"
              max="30"
              value={fontSize}
              onChange={e => setFontSize(Number(e.target.value))}
            />
          </div>
        </div>

        <ControlPanel
          raceState={roundData?.race_state}
          droop_quota={roundData?.droop_quota}
          onCompleteRound={handleCompleteRound}
          onCompleteRace={handleCompleteRace}
          loading={loading}
        />

        {roundData && (
          <TabulationGrid
            candidates={roundData.candidates}
            raceState={roundData.race_state}
            maxWinners={roundData.max_winners}
            fontSize={fontSize}
          />
        )}

        <div className="status-bar">
          Race: {roundData?.position || '—'} ({roundData?.race_state || '—'})
          {' | '}
          Round: {roundData?.round_number || '—'} ({roundData?.round_state || '—'})
        </div>
      </div>

      {showAbout && <AboutDialog onClose={() => setShowAbout(false)} />}
    </div>
  )
}
