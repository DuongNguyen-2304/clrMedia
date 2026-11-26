# Multi-stage Dockerfile for ClearMedia.AI (GitHub + Hugging Face Spaces Ready)
FROM node:20-slim AS frontend-builder
WORKDIR /app/landing-page
COPY landing-page/package*.json ./
RUN npm ci --silent
COPY landing-page/ ./
RUN npm run build

FROM python:3.11-slim

# Install FFmpeg and system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for Hugging Face Spaces compatibility
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH

WORKDIR $HOME/app

# Install Python dependencies
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy backend code and built frontend
COPY --chown=user app.py run_server.py ./
COPY --chown=user core/ ./core/
COPY --chown=user --from=frontend-builder /app/landing-page/dist ./landing-page/dist

# Ensure runtime directories exist
RUN mkdir -p temp_cache outputs downloads

EXPOSE 7860
CMD ["python", "app.py"]
