import os
import logging
import tempfile
import zipfile

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from backend.Election import Election
from backend.ElectionRace import ElectionRace
from backend.ElectionRaceRound import ElectionRaceRound
from backend.ElectionRaceError import ElectionRaceError
from interfaces.api.session_store import SessionStore

logger = logging.getLogger("election")

app = FastAPI(title="UCSB AS Election Tabulator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

store = SessionStore()


# --------------- Request / Response Models ---------------

class ElectionCreateRequest(BaseModel):
    config_path: str
    candidate_path: str
    ballot_path: str


# --------------- Helpers ---------------

def _get_session(session_id: str):
    session = store.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or expired.")
    return session


def _get_race(session, race_id: str) -> ElectionRace:
    try:
        return session["election"].get_race(race_id)
    except LookupError:
        raise HTTPException(status_code=404, detail="Race not found.")


def _get_round(race: ElectionRace, round_num):
    rounds = race.rounds()
    if round_num == "latest":
        r = race.get_round_latest()
        if r is None:
            raise HTTPException(status_code=404, detail="No rounds available.")
        return r
    try:
        idx = int(round_num) - 1
        return rounds[idx]
    except (ValueError, IndexError):
        raise HTTPException(status_code=404, detail="Round not found.")


def _race_state_label(state):
    return {ElectionRace.ADDING: "ADDING", ElectionRace.TABULATING: "TABULATING", ElectionRace.COMPLETE: "COMPLETE"}.get(state, str(state))


def _round_state_label(state):
    return {ElectionRaceRound.INCOMPLETE: "INCOMPLETE", ElectionRaceRound.COMPLETE: "COMPLETE"}.get(state, str(state))


def _serialize_race(race: ElectionRace):
    return {
        "id": race.id(),
        "position": race.position(),
        "state": _race_state_label(race.state()),
        "max_winners": race.max_winners(),
        "droop_quota": race.droop_quota(),
        "round_count": len(race.rounds()),
        "extended_data": race.extended_data(),
        "winners": [c.name() for c in race.winners()],
    }


def _serialize_round_data(race: ElectionRace, election_round: ElectionRaceRound):
    table_data = ElectionRace.get_data_table(election_round)
    candidates = []
    for row in table_data:
        candidates.append({
            "name": row[0],
            "party": row[1],
            "status": row[2],
            "score": row[3],
            "quota_pct": float(row[4]),
        })
    return {
        "race_id": race.id(),
        "position": race.position(),
        "race_state": _race_state_label(race.state()),
        "droop_quota": race.droop_quota(),
        "max_winners": race.max_winners(),
        "round_number": election_round.round(),
        "round_state": _round_state_label(election_round.state()),
        "total_rounds": len(race.rounds()),
        "candidates": candidates,
        "winners": [c.name() for c in race.winners()],
    }


def _create_election_from_paths(config_path, candidate_path, ballot_path):
    """Shared logic to create an Election from file paths."""
    try:
        election = Election(config_path)
    except (ValueError, KeyError, IOError) as e:
        raise HTTPException(status_code=400, detail=f"Unable to load configuration file: {e}")

    try:
        election.load_candidates(candidate_path)
    except (ValueError, KeyError, IOError) as e:
        raise HTTPException(status_code=400, detail=f"Unable to load candidate file: {e}")

    try:
        election.load_ballots(ballot_path, None)
    except (ValueError, KeyError, IOError) as e:
        raise HTTPException(status_code=400, detail=f"Unable to load ballot file: {e}")

    for race in election.get_race_all():
        race.run()

    return election


# --------------- Endpoints ---------------

@app.post("/api/election")
def create_election(req: ElectionCreateRequest):
    election = _create_election_from_paths(req.config_path, req.candidate_path, req.ballot_path)
    session_id = store.create(election)
    return {
        "session_id": session_id,
        "races": [_serialize_race(r) for r in election.get_race_all()],
    }


from fastapi import UploadFile, File

@app.post("/api/election/upload")
async def create_election_upload(file: UploadFile = File(...)):
    """Upload a zip file containing the data directory (config, candidates, ballots, parsers).
    The zip must contain a configuration.json at its root or in a subdirectory."""
    upload_dir = tempfile.mkdtemp(prefix="election_")
    zip_path = os.path.join(upload_dir, "upload.zip")
    try:
        contents = await file.read()
        with open(zip_path, "wb") as f:
            f.write(contents)
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(upload_dir)
        os.remove(zip_path)

        # Find the configuration file
        config_path = None
        for root, dirs, files in os.walk(upload_dir):
            for fname in files:
                if fname == "configuration.json":
                    config_path = os.path.join(root, fname)
                    break
            if config_path:
                break

        if not config_path:
            raise HTTPException(status_code=400, detail="No configuration.json found in uploaded zip.")

        # Find candidates and ballots from the configuration
        import json
        with open(config_path) as cf:
            config_data = json.load(cf)

        config_dir = os.path.dirname(config_path)
        candidate_path = os.path.join(config_dir, os.path.basename(config_data.get("candidate_file", "candidates.json")))
        ballot_path = os.path.join(config_dir, os.path.basename(config_data.get("ballot_file", "ballots.json")))

        election = _create_election_from_paths(config_path, candidate_path, ballot_path)
        session_id = store.create(election, upload_dir=upload_dir)
        return {
            "session_id": session_id,
            "races": [_serialize_race(r) for r in election.get_race_all()],
        }
    except HTTPException:
        raise
    except Exception as e:
        import shutil
        shutil.rmtree(upload_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=f"Failed to process upload: {e}")


@app.delete("/api/election/{session_id}")
def delete_election(session_id: str):
    store.delete(session_id)
    return {"status": "ok"}


@app.get("/api/election/{session_id}/races")
def get_races(session_id: str):
    session = _get_session(session_id)
    election = session["election"]
    return {"races": [_serialize_race(r) for r in election.get_race_all()]}


@app.get("/api/election/{session_id}/race/{race_id}/round/{round_num}")
def get_round_data(session_id: str, race_id: str, round_num: str):
    session = _get_session(session_id)
    race = _get_race(session, race_id)
    election_round = _get_round(race, round_num)
    return _serialize_round_data(race, election_round)


@app.post("/api/election/{session_id}/race/{race_id}/complete-round")
def complete_round(session_id: str, race_id: str):
    session = _get_session(session_id)
    race = _get_race(session, race_id)

    if race.state() == ElectionRace.COMPLETE:
        latest = race.get_round_latest()
        return _serialize_round_data(race, latest)

    current_round = race.get_round_latest()
    if current_round is None:
        raise HTTPException(status_code=400, detail="Race has no rounds.")

    # Match TabulationThread.complete_round() logic:
    # Loop race.run() while the current round is INCOMPLETE.
    # Catch ElectionRaceError to handle backend edge cases (e.g. 0-voter races)
    # — the wxPython GUI's TabulationThread also wraps run() in try/except.
    try:
        while current_round.state() != ElectionRaceRound.COMPLETE:
            race.run()
        # One more run() after the round completes (creates next round or finalizes)
        race.run()
    except ElectionRaceError:
        pass

    latest = race.get_round_latest()
    return _serialize_round_data(race, latest)


@app.post("/api/election/{session_id}/race/{race_id}/complete-race")
def complete_race(session_id: str, race_id: str):
    session = _get_session(session_id)
    race = _get_race(session, race_id)

    if race.state() == ElectionRace.COMPLETE:
        latest = race.get_round_latest()
        return _serialize_round_data(race, latest)

    # Match TabulationThread.run() for TYPE_COMPLETE_RACE:
    # Repeatedly complete rounds until the race is done
    try:
        while race.state() != ElectionRace.COMPLETE:
            current_round = race.get_round_latest()
            while current_round.state() != ElectionRaceRound.COMPLETE:
                race.run()
            race.run()
    except ElectionRaceError:
        pass

    latest = race.get_round_latest()
    return _serialize_round_data(race, latest)


# --------------- Static file serving (production) ---------------

_web_dist = os.path.join(os.path.dirname(__file__), "..", "web", "dist")
if os.path.isdir(_web_dist):
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = os.path.join(_web_dist, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(_web_dist, "index.html"))
