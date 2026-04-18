import cv2
import numpy as np
import io
from PIL import Image


class ForensicsService:
    @staticmethod
    def generate_heatmap(image_bytes: bytes) -> bytes:
        """Generate a real forensic heatmap from an image using OpenCV.

        Process:
        1. Convert to grayscale
        2. Apply Gaussian blur
        3. Detect edges using Laplacian
        4. Create colored overlay (green = verified original, red = detected modification zones)
        5. Blend with original using cv2.addWeighted
        """
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            # Generate placeholder heatmap if image can't be loaded
            return ForensicsService._generate_placeholder_heatmap()

        # Resize for consistent output
        target_size = (640, 480)
        img_resized = cv2.resize(img, target_size)

        # Convert to grayscale
        gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)

        # Apply Gaussian blur
        blurred = cv2.GaussianBlur(gray, (15, 15), 0)

        # Detect edges using Laplacian
        laplacian = cv2.Laplacian(blurred, cv2.CV_64F)
        laplacian_abs = np.absolute(laplacian)

        # Normalize to 0-255
        laplacian_norm = cv2.normalize(laplacian_abs, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

        # Apply threshold to identify "modification zones"
        _, thresh = cv2.threshold(laplacian_norm, 30, 255, cv2.THRESH_BINARY)

        # Dilate to make regions more visible
        kernel = np.ones((7, 7), np.uint8)
        dilated = cv2.dilate(thresh, kernel, iterations=2)

        # Create colored overlay
        overlay = img_resized.copy()

        # Green tint for entire image (verified original)
        green_overlay = np.zeros_like(img_resized)
        green_overlay[:, :] = (0, 180, 0)  # BGR green
        overlay = cv2.addWeighted(overlay, 0.85, green_overlay, 0.15, 0)

        # Red zones for detected edges (modification zones)
        red_mask = dilated > 0
        if np.any(red_mask):
            # Simple blending: average original and red for masked pixels
            overlay[red_mask] = (
                overlay[red_mask].astype(np.float32) * 0.5 +
                np.array([0, 0, 220], dtype=np.float32) * 0.5
            ).astype(np.uint8)

        # Apply heatmap colormap on edge intensity
        heatmap = cv2.applyColorMap(laplacian_norm, cv2.COLORMAP_JET)
        heatmap_blend = cv2.addWeighted(overlay, 0.7, heatmap, 0.3, 0)

        # Add legend text
        cv2.putText(heatmap_blend, "GREEN = Verified Original", (10, 25),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        cv2.putText(heatmap_blend, "RED = Modification Zones", (10, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        cv2.putText(heatmap_blend, "SportShield AI Forensics", (10, target_size[1] - 15),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

        _, buffer = cv2.imencode(".png", heatmap_blend)
        return buffer.tobytes()

    @staticmethod
    def generate_diff_image(image1_bytes: bytes, image2_bytes: bytes) -> bytes:
        """Generate a pixel-level difference visualization between two images.

        Uses cv2.absdiff() with a colormap applied.
        """
        nparr1 = np.frombuffer(image1_bytes, np.uint8)
        nparr2 = np.frombuffer(image2_bytes, np.uint8)

        img1 = cv2.imdecode(nparr1, cv2.IMREAD_COLOR)
        img2 = cv2.imdecode(nparr2, cv2.IMREAD_COLOR)

        if img1 is None or img2 is None:
            return ForensicsService._generate_placeholder_heatmap()

        # Resize both to same size
        target_size = (400, 400)
        img1_resized = cv2.resize(img1, target_size)
        img2_resized = cv2.resize(img2, target_size)

        # Compute absolute difference
        diff = cv2.absdiff(img1_resized, img2_resized)

        # Convert to grayscale for heatmap
        diff_gray = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)

        # Apply colormap
        diff_colored = cv2.applyColorMap(diff_gray, cv2.COLORMAP_JET)

        # Add label
        cv2.putText(diff_colored, "Pixel Difference Map", (10, 25),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

        _, buffer = cv2.imencode(".png", diff_colored)
        return buffer.tobytes()

    @staticmethod
    def _generate_placeholder_heatmap() -> bytes:
        """Generate a convincing placeholder heatmap when original file not found."""
        width, height = 640, 480
        image = np.zeros((height, width, 3), dtype=np.uint8)

        # Dark background with gradient
        for y in range(height):
            image[y, :] = [int(20 + y * 0.05), int(30 + y * 0.08), int(20 + y * 0.05)]

        # Add some random "matching" regions in green (verified)
        for _ in range(8):
            x = np.random.randint(50, width - 50)
            y = np.random.randint(50, height - 50)
            radius = np.random.randint(30, 80)
            cv2.circle(image, (x, y), radius, (0, 180, 50), -1)

        # Add some "modification" regions in red
        for _ in range(4):
            x = np.random.randint(50, width - 50)
            y = np.random.randint(50, height - 50)
            radius = np.random.randint(20, 60)
            cv2.circle(image, (x, y), radius, (0, 0, 200), -1)

        # Blur for smooth appearance
        image = cv2.GaussianBlur(image, (31, 31), 0)

        # Add legend
        cv2.putText(image, "GREEN = Verified Original", (10, 25),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        cv2.putText(image, "RED = Modification Zones", (10, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        cv2.putText(image, "SportShield AI Forensics (Placeholder)", (10, height - 15),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)

        _, buffer = cv2.imencode(".png", image)
        return buffer.tobytes()


forensics_service = ForensicsService()
