# Product Context

- Problem: Extracting reliable text and key information from images (flyers/posters) is inconsistent across sources. Need a simple service that converts images into high-signal structured facts.
- Solution: A stateless HTTP API to upload an image and receive:
  - Raw OCR text
  - Key info bullets (facts like times, instructors, locations)
  - Summary
  - Processing metadata (sizes, ratios, model, neurons, estimated USD cost)
- User Experience:
  - POST binary (`/extract`) or form-data (`/extract-form`, `/extract-form-enhance`).
  - Sane errors with codes: INVALID_IMAGE, PROCESSING_FAILED, COMPRESSION_FAILED, VISION_MODEL_FAILED, SERVICE_UNAVAILABLE, INTERNAL_ERROR.
  - Health/status endpoints for ops (`/health`, `/status`).
