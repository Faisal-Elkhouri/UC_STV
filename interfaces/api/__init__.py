import uvicorn


def run(parsed_arguments):
    uvicorn.run(
        "interfaces.api.app:app",
        host="0.0.0.0",
        port=8000,
        workers=1,
    )
