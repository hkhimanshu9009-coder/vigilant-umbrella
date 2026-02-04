class ImageFallbackService:
    @staticmethod
    def generate_image(prompt):
        # Pollinations.ai (Free, no key needed)
        url = f"https://image.pollinations.ai/prompt/{prompt.replace(' ', '%20')}"
        return url, f"I've created this image for you: {prompt}"
