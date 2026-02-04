import os
import requests

class DeepSeekService:
    def __init__(self):
        self.api_key = os.getenv("DEEPSEEK_API_KEY", "").strip()
        self.api_url = "https://api.deepseek.com/v1/chat/completions"

    def generate_text(self, system_prompt, user_message):
        if not self.api_key:
            return None, "DeepSeek API Key is missing."
        
        try:
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "deepseek-chat",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message}
                    ],
                    "stream": False
                },
                timeout=30
            )
            data = response.json()
            if response.status_code == 200:
                return data['choices'][0]['message']['content'], None
            return None, f"DeepSeek error: {data.get('error', {}).get('message', 'Unknown error')}"
        except Exception as e:
            return None, str(e)
