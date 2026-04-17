import cv2
import numpy as np
import io

class ForensicsService:
    @staticmethod
    def generate_mock_heatmap(detection_id: str) -> bytes:
        # Create a mock heatmap (random color overlay on a blank image)
        width, height = 640, 480
        image = np.zeros((height, width, 3), dtype=np.uint8)
        
        # Add some random "matching" regions
        for _ in range(5):
            x = np.random.randint(0, width)
            y = np.random.randint(0, height)
            radius = np.random.randint(20, 100)
            cv2.circle(image, (x, y), radius, (0, 0, 255), -1) # Red matches
            
        # Blur the heatmap
        image = cv2.GaussianBlur(image, (51, 51), 0)
        
        _, buffer = cv2.imencode(".png", image)
        return buffer.tobytes()

forensics_service = ForensicsService()
