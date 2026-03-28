import asyncio
import sys

from backend.services.llm_service import chat

async def main():
    print("Starting chat")
    try:
        res = await chat("What is tomato blight?", user_language="en")
        print("Result:", res)
    except Exception as e:
        print("Crash:", str(e))

asyncio.run(main())
