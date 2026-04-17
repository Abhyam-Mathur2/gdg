import imagehash
from PIL import Image
import cv2
import numpy as np
import io

class FingerprintService:
    @staticmethod
    def generate_phash(image_bytes: bytes) -> str:
        img = Image.open(io.BytesIO(image_bytes))
        return str(imagehash.phash(img))

    @staticmethod
    def generate_sift_features(image_bytes: bytes):
        # Convert bytes to opencv format
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # SIFT detector
        sift = cv2.SIFT_create()
        keypoints, descriptors = sift.detectAndCompute(img, None)
        
        # Return descriptors as a list for JSON storage
        if descriptors is not None:
            return descriptors.tolist()
        return []

    @staticmethod
    def calculate_similarity(hash1: str, hash2: str) -> float:
        # pHash similarity (1 - hamming_distance / hash_length)
        h1 = imagehash.hex_to_hash(hash1)
        h2 = imagehash.hex_to_hash(hash2)
        diff = h1 - h2
        # Standard pHash is 64-bit (8x8)
        similarity = 1 - (diff / 64.0)
        return similarity

fingerprint_service = FingerprintService()
