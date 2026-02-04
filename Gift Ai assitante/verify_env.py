import os
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
env_path = os.path.join(basedir, '.env')
load_dotenv(env_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip() or None
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip() or None

print(f"GEMINI_API_KEY: {'Present' if GEMINI_API_KEY else 'Missing'}")
print(f"GROQ_API_KEY: {'Present' if GROQ_API_KEY else 'Missing'}")
