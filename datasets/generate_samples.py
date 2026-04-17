import cv2
import numpy as np
import os

def create_image(filename, text, color=(255, 255, 255)):
    img = np.zeros((500, 500, 3), dtype=np.uint8)
    cv2.putText(img, text, (50, 250), cv2.FONT_HERSHEY_SIMPLEX, 1.5, color, 3)
    cv2.imwrite(filename, img)
    return img

def main():
    os.makedirs('datasets/original', exist_ok=True)
    os.makedirs('datasets/modified', exist_ok=True)
    os.makedirs('datasets/unrelated', exist_ok=True)

    # 1. Original Samples
    create_image('datasets/original/sample1_original.jpg', 'SuperBowl 2026', (0, 255, 0))
    create_image('datasets/original/sample2_original.jpg', 'NBA Finals Game 7', (255, 0, 0))
    create_image('datasets/original/sample3_original.jpg', 'PGA Tour Masters', (0, 0, 255))

    # 2. Modified Samples (Simulate Theft)
    # Cropped
    img1 = cv2.imread('datasets/original/sample1_original.jpg')
    cropped = img1[100:400, 100:400]
    cv2.imwrite('datasets/modified/sample1_cropped.jpg', cropped)

    # Watermarked
    img2 = cv2.imread('datasets/original/sample1_original.jpg')
    cv2.putText(img2, "@StolenContent_User", (200, 450), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
    cv2.imwrite('datasets/modified/sample1_watermarked.jpg', img2)

    # Resized/Compressed (Simulated via resize)
    img3 = cv2.imread('datasets/original/sample2_original.jpg')
    resized = cv2.resize(img3, (100, 100))
    cv2.imwrite('datasets/modified/sample2_resized.jpg', resized)

    # 3. Unrelated Samples
    create_image('datasets/unrelated/unrelated1.jpg', 'Cooking Recipe #1', (255, 255, 255))
    create_image('datasets/unrelated/unrelated2.jpg', 'Tech Review Blog', (100, 100, 100))

    print("✅ Sample datasets generated successfully in datasets/ folder.")

if __name__ == "__main__":
    main()
