"""Local U2-Net foreground extraction. Read a poster and OCR boxes from stdin.

U2NetP weights from https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
SHA256 309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8
"""
import base64
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
import onnxruntime as ort


def detect(image, regions):
    height, width = image.shape[:2]
    side = 320
    rgb = cv.resize(image, (side, side), interpolation=cv.INTER_AREA)[:, :, ::-1].copy()
    scale = np.array([width, height]) / side
    lettering = np.zeros((side, side), np.uint8)
    for line in regions:
        x, y = np.floor([line["x"], line["y"]] / scale).astype(int)
        w, h = np.ceil([line["w"], line["h"]] / scale).astype(int)
        lettering[y:y+h+1, x:x+w+1] = 255
    # Printed quotes and titles can look like one large foreground object.
    # Remove them only from the image used for inference.
    rgb = cv.inpaint(rgb, lettering, 4, cv.INPAINT_TELEA)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    model = ort.InferenceSession(str(Path(__file__).with_name("u2netp.onnx")), options,
                                 providers=["CPUExecutionProvider"])
    occupied = np.zeros_like(lettering)
    components = []
    for attempt in range(2):
        pixels = rgb / max(1, int(rgb.max()))
        tensor = ((pixels - [.485, .456, .406]) / [.229, .224, .225]).astype("float32")
        scores = model.run(None, {model.get_inputs()[0].name: tensor.transpose(2, 0, 1)[None]})[0][0, 0]
        mask = (scores > (.55 if not attempt else .48)).astype(np.uint8)
        mask[occupied != 0] = 0
        contours, _ = cv.findContours(mask, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
        before = len(components)
        for contour in sorted(contours, key=cv.contourArea, reverse=True):
            area = cv.contourArea(contour)
            if area < (1000 if attempt else 185) or area > side*side*.88:
                continue
            component = np.zeros_like(mask)
            cv.drawContours(component, [contour], -1, 1, cv.FILLED)
            if scores[component != 0].max() < .91 or (component & lettering).sum() > .45 * area:
                continue
            # Ignore residual thin edges left behind by the first extraction.
            if attempt and (cv.dilate(occupied, np.ones((11, 11), np.uint8)) & component).sum() > area * .25:
                continue
            # The first pass can pick up just a bright detail of a second subject.
            # Join fragments enclosed by the larger outline instead of duplicating it.
            if attempt:
                x, y, w, h = cv.boundingRect(contour)
                for part in components.copy():
                    size = part.sum()
                    if size < area * .45 and part[y:y+h, x:x+w].sum() > size * .85:
                        component |= part
                        components = [old for old in components if old is not part]
                        component = cv.morphologyEx(component, cv.MORPH_CLOSE, np.ones((9, 9), np.uint8))
            components.append(component)
            occupied |= component
            if len(components) >= 12:
                break
        if attempt or len(components) == before or len(components) >= 12:
            break
        # A second pass can find a secondary object behind the main subject.
        occupied = cv.dilate(occupied, np.ones((5, 5), np.uint8))
        rgb = cv.inpaint(rgb, occupied, 4, cv.INPAINT_TELEA)
    objects = []
    for component in components:
        contours, _ = cv.findContours(component, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
        contour = max(contours, key=cv.contourArea)
        tolerance = .65
        polygon = cv.approxPolyDP(contour, tolerance, True)
        while len(polygon) > 240:
            tolerance *= 1.3
            polygon = cv.approxPolyDP(contour, tolerance, True)
        if len(polygon) < 3:
            continue
        coords = polygon[:, 0, :].astype(float)
        coords[coords == side-1] = side
        objects.append(np.rint(coords * scale).astype(int).tolist())
    return objects


if __name__ == "__main__":
    payload = json.load(sys.stdin)
    data = np.frombuffer(base64.b64decode(payload["image"]), dtype=np.uint8)
    print(json.dumps(detect(cv.imdecode(data, cv.IMREAD_COLOR), payload["regions"])))
