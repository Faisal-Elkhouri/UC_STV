# Stage 1: Build React frontend
FROM node:20-alpine AS frontend
WORKDIR /app/interfaces/web
COPY interfaces/web/package.json interfaces/web/package-lock.json* ./
RUN npm ci
COPY interfaces/web/ ./
RUN npm run build

# Stage 2: Python runtime
FROM python:3.10-slim
WORKDIR /app

RUN pip install --no-cache-dir \
    jsonschema==2.5.1 \
    terminaltables==2.1.0 \
    fastapi \
    uvicorn[standard] \
    python-multipart

COPY . /app
COPY --from=frontend /app/interfaces/web/dist /app/interfaces/web/dist

EXPOSE 8000

CMD ["python3", "ElectionApplication.py", "--interface", "api"]
