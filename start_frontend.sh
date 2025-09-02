#!/bin/bash

echo "🚀 Starting Academic Review Simulator React Frontend..."
echo "📋 Frontend will be available at: http://localhost:3000"
echo

cd frontend

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
fi

# Start the development server
npm run dev