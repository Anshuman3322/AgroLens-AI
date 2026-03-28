import requests
import json

url = "https://api.sarvam.ai/chat/completions"
headers = {
    "api-subscription-key": "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV",
    "Content-Type": "application/json"
}

for model_name in ["sarvam-30b", "sarvam-2b-v0.5", "sarvam-1"]:
    print(f"Testing model: {model_name}")
    data = {"model": model_name, "messages": [{"role": "user", "content": "hello"}], "max_tokens": 50}
    try:
        res = requests.post(url, headers=headers, json=data)
        print("Status", res.status_code)
        try:
            rjson = res.json()
            if 'choices' in rjson:
                print("SUCCESS!", rjson['choices'][0]['message']['content'][:50])
                break
            else:
                print("JSON Error:", rjson)
        except:
            pass
    except:
        pass

