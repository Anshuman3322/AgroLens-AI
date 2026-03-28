import requests
import json
import sys

endpoints = [
    "https://api.sarvam.ai/v1/chat/completions",
    "https://api.sarvam.ai/chat/completions"
]
models = ["sarvam-1"]

headers = {
    "api-subscription-key": "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV",
    "Content-Type": "application/json"
}

with open("output_sarvam_test.txt", "w", encoding="utf-8") as f:
    for ep in endpoints:
        for m in models:
            f.write(f"Testing {ep} with model {m}\n")
            data = {"model": m, "messages": [{"role": "user", "content": "hi"}]}
            try:
                res = requests.post(ep, headers=headers, json=data)
                f.write(f"Status: {res.status_code}\n")
                if res.status_code == 200:
                    f.write("SUCCESS! " + res.text[:200] + "\n")
                else:
                    try:
                        f.write(json.dumps(res.json(), indent=2) + "\n")
                    except Exception as e:
                        f.write(res.text + "\n")
            except Exception as e:
                f.write(str(e) + "\n")

