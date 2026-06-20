# FastAPI proxy that runs the Express (Node.js + Prisma + MySQL) backend as a child
# process and forwards all requests to it. Required because supervisor is read-only
# and must run "uvicorn server:app --host 0.0.0.0 --port 8001".
import os
import subprocess
import time
import atexit
import socket
import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import StreamingResponse, PlainTextResponse
from starlette.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from pathlib import Path

EXPRESS_DIR = Path("/app/backend-node")
EXPRESS_PORT = int(os.environ.get("EXPRESS_PORT", "3001"))
EXPRESS_URL = f"http://127.0.0.1:{EXPRESS_PORT}"

_process: subprocess.Popen | None = None


def _port_open(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.5):
            return True
    except OSError:
        return False


def _start_express():
    global _process
    if _port_open("127.0.0.1", EXPRESS_PORT):
        print(f"[proxy] Express already running on :{EXPRESS_PORT}")
        return
    print(f"[proxy] Starting Express backend in {EXPRESS_DIR} ...")
    _process = subprocess.Popen(
        ["node", "src/server.js"],
        cwd=str(EXPRESS_DIR),
        env={**os.environ, "PORT": str(EXPRESS_PORT)},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # wait for readiness
    for _ in range(60):
        if _port_open("127.0.0.1", EXPRESS_PORT):
            print(f"[proxy] Express up on :{EXPRESS_PORT}")
            return
        time.sleep(0.5)
    print("[proxy] WARNING: Express did not come up in time")


def _stop_express():
    global _process
    if _process and _process.poll() is None:
        _process.terminate()
        try:
            _process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            _process.kill()


atexit.register(_stop_express)


@asynccontextmanager
async def lifespan(app: FastAPI):
    _start_express()
    app.state.client = httpx.AsyncClient(base_url=EXPRESS_URL, timeout=60.0)
    try:
        yield
    finally:
        await app.state.client.aclose()
        _stop_express()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/proxy/status")
async def proxy_status():
    return {"express_running": _port_open("127.0.0.1", EXPRESS_PORT), "express_url": EXPRESS_URL}


async def _proxy(request: Request, path: str) -> Response:
    client: httpx.AsyncClient = request.app.state.client
    url = f"/api/{path}" if path else "/api"
    method = request.method
    headers = {k: v for k, v in request.headers.items()
               if k.lower() not in ("host", "content-length", "connection")}
    body = await request.body()
    params = dict(request.query_params)
    try:
        upstream = await client.request(method, url, content=body, headers=headers, params=params)
    except httpx.ConnectError:
        return PlainTextResponse("Upstream backend not reachable", status_code=502)
    # Pass-through
    excluded = {"content-encoding", "transfer-encoding", "connection", "content-length"}
    resp_headers = {k: v for k, v in upstream.headers.items() if k.lower() not in excluded}
    return Response(content=upstream.content, status_code=upstream.status_code, headers=resp_headers)


@app.api_route("/api", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
async def root_api(request: Request):
    return await _proxy(request, "")


@app.api_route("/api/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
async def proxy(request: Request, path: str):
    return await _proxy(request, path)
