#!/bin/bash
cd /Users/jagodallagnol/Desktop

echo "🚀 Starting Astr0racl3 Full Stack..."
echo ""

# Kill any existing processes
killall node python3 2>/dev/null || true
sleep 1

# Start backend
echo "📡 Starting Backend on port 3000..."
node server/xumm-backend.js > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
sleep 2

# Start frontend
echo "🎨 Starting Frontend on port 8080..."
python3 -m http.server 8080 --directory public > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 1

echo ""
echo "✅ SYSTEM RUNNING"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🌐 FRONTEND (UI):        http://localhost:8080"
echo "🔗 BACKEND API:          http://localhost:3000"
echo "💚 HEALTH CHECK:         http://localhost:3000/api/health"
echo "🪐 ASTRO API:            http://localhost:3000/api/astro"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Process IDs: Backend=$BACKEND_PID  Frontend=$FRONTEND_PID"
echo ""
echo "Logs:"
echo "  Backend:  tail -f /tmp/backend.log"
echo "  Frontend: tail -f /tmp/frontend.log"
echo ""
echo "To stop: killall node python3"
echo ""

# Keep script running
wait
