#!/bin/bash
# Start Backend
echo "Starting Backend..."
cd backend && ../backend_venv/bin/uvicorn main:app --reload --port 8000 &
PID_BACKEND=$!

# Start Frontend
echo "Starting Frontend..."
cd frontend && npm run dev &
PID_FRONTEND=$!

# Handle shutdown
trap "kill $PID_BACKEND $PID_FRONTEND" EXIT
wait
