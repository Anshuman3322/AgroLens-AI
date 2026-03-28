import requests
import json
import sys

endpoints = [
    "https://api.sarvam.ai/chat/completions",
    "https://api.sarvam.ai/v1/chat/completions"
]
models = ["sarvam-30b", "sarvam-105b", "sarvam-1"]

headers = {
    "api-subscription-key": "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV",
    "Content-Type": "application/json"
}

for ep in endpoints:
    for m in models:
        print(f"Testing {ep} with model {m}")
        data = {"model": m, "messages": [{"role": "user", "content": "hi"}]}
        try:
            res = requests.post(ep, headers=headers, json=data)
            print("Status:", res.status_code)
            if res.status_code == 200:
                print("SUCCESS!", res.text[:200])
                sys.exit(0)
            else:
                try:
                    print(res.json())
                except:
                    pass
        except:
            pass
