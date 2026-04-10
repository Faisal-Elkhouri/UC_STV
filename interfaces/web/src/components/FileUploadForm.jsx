import { useState } from 'react'
import * as api from '../api'

export default function FileUploadForm({ onCreated }) {
  const [mode, setMode] = useState('path') // 'path' | 'upload'
  const [configPath, setConfigPath] = useState('')
  const [candidatePath, setCandidatePath] = useState('')
  const [ballotPath, setBallotPath] = useState('')
  const [zipFile, setZipFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const canSubmitPath = configPath && candidatePath && ballotPath
  const canSubmitUpload = zipFile !== null
  const canSubmit = mode === 'path' ? canSubmitPath : canSubmitUpload

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      let data
      if (mode === 'path') {
        data = await api.createElection(configPath, candidatePath, ballotPath)
      } else {
        data = await api.createElectionUpload(zipFile)
      }
      onCreated(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="setup-view">
      <h2>Load Election</h2>

      <div className="mode-toggle">
        <label>
          <input
            type="radio"
            name="mode"
            value="path"
            checked={mode === 'path'}
            onChange={() => setMode('path')}
          />{' '}
          Server File Paths
        </label>
        {' '}
        <label>
          <input
            type="radio"
            name="mode"
            value="upload"
            checked={mode === 'upload'}
            onChange={() => setMode('upload')}
          />{' '}
          Upload Zip
        </label>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        {mode === 'path' ? (
          <>
            <div className="form-group">
              <label>Configuration File</label>
              <input
                type="text"
                placeholder="e.g. data/ucsb/generated/configuration.json"
                value={configPath}
                onChange={e => setConfigPath(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Candidate File</label>
              <input
                type="text"
                placeholder="e.g. data/ucsb/generated/candidates.json"
                value={candidatePath}
                onChange={e => setCandidatePath(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Ballot File</label>
              <input
                type="text"
                placeholder="e.g. data/ucsb/generated/ballots.json"
                value={ballotPath}
                onChange={e => setBallotPath(e.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="form-group">
            <label>Data Directory (Zip)</label>
            <input
              type="file"
              accept=".zip"
              onChange={e => setZipFile(e.target.files[0] || null)}
            />
            <p style={{ fontSize: '0.8rem', color: '#777', marginTop: '5px' }}>
              Zip must contain configuration.json, candidate file, ballot file, and parser directory.
            </p>
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={!canSubmit || loading}>
          {loading ? 'Creating Election...' : 'Create Election'}
        </button>
      </form>
    </div>
  )
}
