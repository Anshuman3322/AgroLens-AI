import requests
import json

url = "https://api.sarvam.ai/v1/models"
headers = {
    "api-subscription-key": "sk_mzhokc4y_DVb8dBZyUcDvS1C3RzYB8fGV"
}
try:
    res = requests.get(url, headers=headers)
    print("v1/models Status:", res.status_code)
    try:
        print(json.dumps(res.json(), indent=2))
    except:
        print(res.text)
except Exception as e:
    pass

url2 = "https://api.sarvam.ai/models"
try:
    res = requests.get(url2, headers=headers)
    print("models Status:", res.status_code)
    try:
        print(json.dumps(res.json(), indent=2))
    except:
        print(res.text)
except Exception as e:
    pass
