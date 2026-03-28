import requests
import json
import time

# Give the server a few seconds to boot
time.sleep(3)

url = "http://localhost:8000/chat"
data = {
    "query": "What is tomato blight?",
    "user_language": "en"
}

try:
    res = requests.post(url, json=data)
    print("Status:", res.status_code)
    try:
        print(json.dumps(res.json(), indent=2))
    except:
        print("Text:", res.text)
except Exception as e:
    print("Error:", str(e))
