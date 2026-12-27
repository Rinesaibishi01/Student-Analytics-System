FROM python:3.11-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jre-headless procps && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY spark/requirements.txt spark/
RUN pip install --no-cache-dir -r spark/requirements.txt
COPY spark/course_stats.py spark/
COPY backend/data backend/data
CMD ["python", "spark/course_stats.py"]
