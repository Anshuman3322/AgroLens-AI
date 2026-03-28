import requests
import json
import sys

# Test 2: /v1/chat/completions format
url = "https://api.sarvam.ai/chat/completions" # old
url_v1 = "https://api.sarvam.ai/v1/chat/completions"

headers = {
    "api-subscription-key": "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV",
    "Content-Type": "application/json"
}

# The model name might be sarvam-1, sarvam-2b-v0.5, or something else.
data = {
    "model": "sarvam-1", 
    "messages": [
        {"role": "system", "content": "hello"}
    ],
    "temperature": 0.7,
    "max_tokens": 150
}

try:
    print("Sending POST request to:", url_v1)
    res = requests.post(url_v1, headers=headers, json=data)
    print("Status Code:", res.status_code)
    try:
        print("Response JSON:", json.dumps(res.json(), indent=2))
    except:
        print("Response Text:", res.text)
except Exception as e:
    print("Exception during request:", str(e))

