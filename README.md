# FastAPI Server Skeleton

## 1. Install dependencies

```bash
cd server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 2. Configure environment variables

Copy `.env.example` to `.env` and adjust values as needed.

## 3. Start server

```bash
cd server
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

## 4. Health check

Open `http://127.0.0.1:8000/health` and expect:

```json
{"status": "ok"}
```
