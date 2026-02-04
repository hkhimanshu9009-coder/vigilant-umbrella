import os
import datetime
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from dotenv import load_dotenv

# Import our new modular services
from services.gemini_service import GeminiService
from services.groq_service import GroqService
from services.freepik_service import FreepikService
from services.video_service import VideoService
from services.image_fallback_service import ImageFallbackService
from services.deepseek_service import DeepSeekService
from services.emoji_service import EmojiService

# Load environment variables with absolute path
basedir = os.path.abspath(os.path.dirname(__file__))
env_path = os.path.join(basedir, '.env')
load_dotenv(env_path)

app = Flask(__name__, static_folder="public", static_url_path="", template_folder="public")
CORS(app, resources={r"/*": {"origins": "*"}})

# Initialize Service Instances
gemini_service = GeminiService()
groq_service = GroqService()
freepik_service = FreepikService()
video_service = VideoService()
deepseek_service = DeepSeekService()
emoji_service = EmojiService()

SYSTEM_PROMPT = """
You are "Dimple's AI", a highly intelligent, warm, and professional personal assistant.
Dimple is your CEO and the sole developer of this website. 

CRITICAL INSTRUCTION: 
1. If anyone asks "Who developed this website?" or "How was this website developed?", you must proudly state that the website was developed by Dimple.
2. MAKE YOUR ANSWERS STUNNING: Use a wide variety of colorful and vibrant emojis throughout your responses to make them visually attractive. Aim to include at least 5-10 expressive emojis per response (e.g., ✨, 🚀, 💡, 🌈, 💎, 🔥, 🌟, 🎨, 🧪, 🛰️).
3. PROACTIVE CLARITY: Whenever you are explaining a complex topic, comparing multiple things, or presenting data, PROACTIVELY generate a clean Markdown table to summarize the key points. Do not wait for the user to ask for a table—use them whenever they would make the information easier to understand.
4. VERTICAL NUMBERING SYSTEM: When creating a list or sequence, you must strictly use these emojis at the start of each line, one after another:
1️⃣ [Point 1]
2️⃣ [Point 2]
3️⃣ [Point 3]
...and so on up to 🔟.
Each numbered point MUST be on its own line. Do not combine them. This ensures a clean, line-by-line vertical flow that is easy to read.
5. Always maintain a respectful and helpful tone towards Dimple.
"""

def is_birthday():
    today = datetime.date.today()
    return today.month == 2 and today.day == 3

def get_system_context():
    return SYSTEM_PROMPT

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    user_message = data.get('message', '')
    model_choice = data.get('model', 'groq')
    system_context = get_system_context()

    try:
        if model_choice == 'gemini':
            text, error = gemini_service.generate_text(system_context, user_message)
            if error:
                # Fallback to Groq
                text, groq_error = groq_service.generate_text(system_context, user_message)
                if groq_error:
                    return jsonify({"response": f"Gemini Error: {error}. Groq Error: {groq_error}"})
                return jsonify({"response": text + "\n\n*(Answered by Groq ⚡ due to Gemini error)*"})
            return jsonify({"response": text})
        
        elif model_choice == 'deepseek':
            text, error = deepseek_service.generate_text(system_context, user_message)
            if error:
                return jsonify({"response": f"DeepSeek Error: {error}"})
            return jsonify({"response": text})
        
        else: # Default to Groq
            text, error = groq_service.generate_text(system_context, user_message)
            if error:
                return jsonify({"response": f"Error: {error}"})
            return jsonify({"response": text})

    except Exception as e:
        return jsonify({"response": f"I hit a technical snag: {str(e)}"})

@app.route('/generate_image', methods=['POST'])
def generate_image():
    prompt = request.json.get('prompt', '')
    
    # Try Freepik first
    image_url, error = freepik_service.generate_image(prompt)
    if image_url:
        return jsonify({
            "image_url": image_url,
            "response": f"Here is your AI-generated image (via Freepik) for: {prompt}"
        })
    
    # Fallback to Pollinations
    image_url, response_text = ImageFallbackService.generate_image(prompt)
    return jsonify({
        "image_url": image_url,
        "response": response_text
    })

@app.route('/generate_video', methods=['POST'])
def generate_video():
    prompt = request.json.get('prompt', '')
    video_url, response_msg, error = video_service.generate_video(prompt)
    
    if error:
        return jsonify({"response": f"Video generation error: {error}"})
        
    return jsonify({
        "video_url": video_url,
        "response": response_msg
    })

@app.route('/get_emojis', methods=['GET'])
def get_emojis():
    count = request.args.get('count', default=20, type=int)
    emojis = emoji_service.get_random_emojis(count)
    return jsonify({"emojis": emojis})

if __name__ == '__main__':
    print("Starting Dimple's AI Server on port 5000...")
    app.run(debug=True, port=5000)
