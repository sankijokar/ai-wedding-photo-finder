import threading
from pathlib import Path

import cv2
import numpy as np

MODELS = Path(__file__).resolve().parent.parent / "models"
DETECTOR_PATH = MODELS / "face_detection_yunet_2023mar.onnx"
RECOGNIZER_PATH = MODELS / "face_recognition_sface_2021dec.onnx"

MATCH_THRESHOLD = 0.363  # SFace cosine threshold, baad mein tune karenge
MAX_SIDE = 2000

_detector = None
_recognizer = None
_lock = threading.Lock()


def _load():
    global _detector, _recognizer
    if _detector is None:
        _detector = cv2.FaceDetectorYN.create(str(DETECTOR_PATH), "", (320, 320), 0.7, 0.3, 5000)
        _recognizer = cv2.FaceRecognizerSF.create(str(RECOGNIZER_PATH), "")
    return _detector, _recognizer


def read_image(data: bytes):
    img = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return None
    h, w = img.shape[:2]
    scale = MAX_SIDE / max(h, w)
    if scale < 1:
        img = cv2.resize(img, (int(w * scale), int(h * scale)))
    return img


def face_embeddings(img):
    """Image ke har chehre ka normalized 128-number fingerprint (bada chehra pehle)."""
    with _lock:
        detector, recognizer = _load()
        h, w = img.shape[:2]
        detector.setInputSize((w, h))
        _, faces = detector.detect(img)
        if faces is None:
            return []
        faces = sorted(faces, key=lambda f: f[2] * f[3], reverse=True)
        result = []
        for face in faces:
            aligned = recognizer.alignCrop(img, face)
            feat = recognizer.feature(aligned).flatten().astype(np.float32)
            feat /= np.linalg.norm(feat)
            result.append(feat)
        return result
