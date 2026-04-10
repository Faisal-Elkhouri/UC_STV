export default function AboutDialog({ onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>UCSB AS Election Tabulator</h2>
        <p><strong>Version:</strong> 1.0</p>
        <p>
          Displays and tabulates voter ballots utilizing a single transferable vote system
          with support for custom election configurations and dynamic ballot format parsing.
        </p>
        <p><strong>Copyright:</strong> Copyright (C) 2016 The Regents of the University of California.</p>
        <p><strong>Website:</strong> <a href="https://www.as.ucsb.edu/" target="_blank" rel="noopener noreferrer">https://www.as.ucsb.edu/</a></p>
        <p><strong>Developer:</strong> Ryan Tse &lt;tse@umail.ucsb.edu&gt;</p>
        <button className="close-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
