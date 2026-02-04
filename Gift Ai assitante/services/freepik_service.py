import os
import requests

class FreepikService:
    def __init__(self):
        self.api_key = os.getenv("FREEPIK_API_KEY", "").strip()

    def generate_image(self, prompt):
        if not self.api_key:
            return None, "Freepik API Key is missing."
        
        try:
            response = requests.post(
                "https://api.freepik.com/v1/ai/text-to-image",
                headers={
                    "x-freepik-api-key": self.api_key,
                    "Content-Type": "application/json"
                },
                json={
                    "prompt": prompt,
                    "num_images": 1,
                    "image_size": "square" 
                },
                timeout=15
            )
            data = response.json()
            if response.status_code == 200 and 'data' in data:
                image_data = data['data'][0]
                if 'base64' in image_data:
                    return f"data:image/png;base64,{image_data['base64']}", None
                elif 'url' in image_data:
                    return image_data['url'], None
            
            return None, f"Freepik error: {data.get('message', 'Unknown error')}"
        except Exception as e:
            return None, str(e)
