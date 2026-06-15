import asyncio
import logging
import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

# Map your existing Next.js env var names to what Vision Agents expects
os.environ.setdefault("STREAM_API_KEY", os.getenv("NEXT_PUBLIC_STREAM_VIDEO_API_KEY", ""))
os.environ.setdefault("STREAM_API_SECRET", os.getenv("STREAM_VIDEO_SECRET_KEY", ""))
os.environ.setdefault("OPENAI_API_KEY", os.getenv("OPENAI_API_KEY", ""))

from fastapi import FastAPI
from pydantic import BaseModel
from vision_agents.core import Agent, User
from vision_agents.plugins import openai, getstream

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("agent-worker")

app = FastAPI(title="SambadAI Agent Worker")

_running: set[asyncio.Task] = set()


class JoinRequest(BaseModel):
    call_id: str
    agent_id: str
    call_type: str = "default"
    agent_name: str = "AI Agent"
    instructions: str = (
        "You are a helpful AI assistant in a live video meeting. "
        "Keep replies short, natural, and conversational."
    )


async def run_agent(req: JoinRequest) -> None:
    logger.info("agent joining call %s (agent=%s)", req.call_id, req.agent_id)
    try:
        agent = Agent(
            edge=getstream.Edge(),
            agent_user=User(name=req.agent_name, id=req.agent_id),
            instructions=req.instructions,
            llm=openai.Realtime(model="gpt-realtime-1.5"),
        )
        call = await agent.create_call(req.call_type, req.call_id)
        async with agent.join(call):
            await agent.simple_response("Briefly greet the participant and offer to help.")
            await agent.finish()
        logger.info("agent left call %s", req.call_id)
    except Exception:
        logger.exception("agent crashed for call %s", req.call_id)


@app.post("/join")
async def join(req: JoinRequest):
    task = asyncio.create_task(run_agent(req))
    _running.add(task)
    task.add_done_callback(_running.discard)
    return {"status": "joining", "call_id": req.call_id}


@app.api_route("/health", methods=["GET", "HEAD"])
async def health():
    return {
        "status": "ok",
        "stream_key": bool(os.getenv("STREAM_API_KEY")),
        "stream_secret": bool(os.getenv("STREAM_API_SECRET")),
        "openai_key": bool(os.getenv("OPENAI_API_KEY")),
        "active_agents": len(_running),
    }