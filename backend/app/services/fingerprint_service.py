import io
import base64
import json


class FingerprintService:
    @staticmethod
    def generate_phash(image_bytes: bytes) -> str:
        """Generate perceptual hash (pHash) for image."""
        import imagehash
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes))
        return str(imagehash.phash(img))

    @staticmethod
    def generate_dhash(image_bytes: bytes) -> str:
        """Generate difference hash (dHash) for image."""
        import imagehash
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes))
        return str(imagehash.dhash(img))

    @staticmethod
    def generate_ahash(image_bytes: bytes) -> str:
        """Generate average hash (aHash) for image."""
        import imagehash
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes))
        return str(imagehash.average_hash(img))

    @staticmethod
    def generate_color_histogram(image_bytes: bytes) -> str:
        """Compute color histogram (8 bins per channel, 24 values total) and return as base64 string."""
        import cv2
        import numpy as np

        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return ""

        hist_values = []
        for channel in range(3):
            hist = cv2.calcHist([img], [channel], None, [8], [0, 256])
            hist = hist.flatten()
            # Normalize
            total = hist.sum()
            if total > 0:
                hist = hist / total
            hist_values.extend(hist.tolist())

        # Encode as base64 string
        hist_json = json.dumps(hist_values)
        return base64.b64encode(hist_json.encode()).decode()

    @staticmethod
    def extract_sift_keypoints(image_bytes: bytes) -> dict:
        """Extract SIFT keypoints count and top 50 keypoints as JSON."""
        import cv2
        import numpy as np

        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return {"count": 0, "keypoints": []}

        sift = cv2.SIFT_create()
        keypoints, descriptors = sift.detectAndCompute(img, None)

        if keypoints is None:
            return {"count": 0, "keypoints": []}

        # Sort by response (strongest first) and take top 50
        sorted_kps = sorted(keypoints, key=lambda kp: kp.response, reverse=True)[:50]

        kp_data = []
        for kp in sorted_kps:
            kp_data.append({
                "x": round(kp.pt[0], 2),
                "y": round(kp.pt[1], 2),
                "size": round(kp.size, 2),
                "angle": round(kp.angle, 2),
                "response": round(kp.response, 6)
            })

        return {
            "count": len(keypoints),
            "keypoints": kp_data
        }

    @staticmethod
    def generate_sift_features(image_bytes: bytes):
        """Legacy method - returns descriptors as list for JSON storage."""
        import cv2
        import numpy as np

        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        sift = cv2.SIFT_create()
        keypoints, descriptors = sift.detectAndCompute(img, None)

        if descriptors is not None:
            return descriptors.tolist()
        return []

    @staticmethod
    def calculate_similarity(hash1: str, hash2: str) -> float:
        """Calculate similarity between two hashes using Hamming distance.
        Returns similarity as float between 0 and 1.
        """
        import imagehash

        if hash1 is None or hash2 is None:
            return 0.0
        if not hash1 or not hash2:
            return 0.0

        try:
            h1 = imagehash.hex_to_hash(hash1)
            h2 = imagehash.hex_to_hash(hash2)
            diff = h1 - h2
            similarity = 1 - (diff / 64.0)
            return max(0.0, similarity)
        except Exception:
            return 0.0

    @staticmethod
    def calculate_tri_hash_similarity(
        phash1: str, dhash1: str, ahash1: str,
        phash2: str, dhash2: str, ahash2: str
    ) -> dict:
        """Calculate weighted tri-hash similarity.
        Combined = (pHash × 0.5) + (dHash × 0.3) + (aHash × 0.2)
        """
        fp = FingerprintService
        phash_sim = fp.calculate_similarity(phash1, phash2)
        dhash_sim = fp.calculate_similarity(dhash1, dhash2)
        ahash_sim = fp.calculate_similarity(ahash1, ahash2)

        combined = (phash_sim * 0.5) + (dhash_sim * 0.3) + (ahash_sim * 0.2)

        return {
            "phash_similarity": round(phash_sim, 4),
            "dhash_similarity": round(dhash_sim, 4),
            "ahash_similarity": round(ahash_sim, 4),
            "combined_score": round(combined, 4)
        }

    @staticmethod
    def calculate_pixel_similarity(image1_bytes: bytes, image2_bytes: bytes) -> float:
        """Compute structural similarity between two images on the pixel level."""
        import cv2
        import numpy as np
        from skimage.metrics import structural_similarity as ssim

        if not image1_bytes or not image2_bytes:
            return 0.0

        nparr1 = np.frombuffer(image1_bytes, np.uint8)
        nparr2 = np.frombuffer(image2_bytes, np.uint8)

        img1 = cv2.imdecode(nparr1, cv2.IMREAD_COLOR)
        img2 = cv2.imdecode(nparr2, cv2.IMREAD_COLOR)

        if img1 is None or img2 is None:
            return 0.0

        target_size = (256, 256)
        img1_resized = cv2.resize(img1, target_size)
        img2_resized = cv2.resize(img2, target_size)

        gray1 = cv2.cvtColor(img1_resized, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(img2_resized, cv2.COLOR_BGR2GRAY)

        score = ssim(gray1, gray2, data_range=255)
        return float(max(0.0, min(1.0, score)))

    @staticmethod
    def color_histogram_similarity(hist_b64_1: str, hist_b64_2: str) -> float:
        """Compute cosine similarity between two color histograms."""
        import numpy as np

        if not hist_b64_1 or not hist_b64_2:
            return 0.0

        try:
            h1 = json.loads(base64.b64decode(hist_b64_1).decode())
            h2 = json.loads(base64.b64decode(hist_b64_2).decode())

            a = np.array(h1)
            b = np.array(h2)

            dot = np.dot(a, b)
            norm_a = np.linalg.norm(a)
            norm_b = np.linalg.norm(b)

            if norm_a == 0 or norm_b == 0:
                return 0.0

            return float(round(dot / (norm_a * norm_b), 4))
        except Exception:
            return 0.0

    @staticmethod
    def classify_match_type(score: float) -> str:
        """Classify match type based on combined similarity score."""
        if score >= 0.95:
            return "Exact Copy"
        elif score >= 0.85:
            return "Near-Identical"
        elif score >= 0.75:
            return "Modified Version"
        elif score >= 0.70:
            return "Suspicious Match"
        return "No Match"


fingerprint_service = FingerprintService()
