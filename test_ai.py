import os
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

# 1. Look for the .env file
env_path = Path(__file__).resolve().parent / '.env'
load_dotenv(dotenv_path=env_path)

# 2. Get the key and clean any hidden spaces
api_key = os.getenv("OPENROUTER_API_KEY")

if api_key:
    api_key = api_key.strip()
else:
    # IF YOUR .ENV IS STILL GIVING ISSUES: 
    # Comment out the line below and paste your actual key string here to test:
    api_key = "sk-or-v1-PASTE_YOUR_ACTUAL_KEY_HERE"

print(f"Testing with key prefix: {api_key[:12]}...")

# 3. Initialize the client with OpenRouter specific requirements
client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=api_key,
    default_headers={
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Health App Test Script"
    }
)

# 4. Make the test request
try:
    print("Sending request to OpenRouter...")
    response = client.chat.completions.create(
        model="openrouter/free",
        messages=[{"role": "user", "content": "Say hello!"}]
    )
    print("\n✅ SUCCESS! Connection established.")
    print("AI Response:", response.choices[0].message.content)

except Exception as e:
    print("\n❌ STILL FAILING.")
    print("Error Details:", str(e))