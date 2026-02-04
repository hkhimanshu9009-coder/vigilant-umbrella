import os
import google.generativeai as genai

class GeminiService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-1.5-flash')
        else:
            self.model = None

    def generate_text(self, system_prompt, user_message):
        if not self.model:
            return None, "Gemini API Key is missing."
        
        try:
            chat_session = self.model.start_chat(history=[])
            response = chat_session.send_message(f"{system_prompt}\n\nUser Message: {user_message}")
            return response.text, None
        except Exception as e:
            return None, str(e)
