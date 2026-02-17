#!/bin/bash

# WEPS Shipping Platform - Quick Setup Script
# سكربت الإعداد السريع لمنصة WEPS

echo "🚀 WEPS Shipping Platform - Quick Setup"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js >= 18"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo "✅ npm version: $(npm --version)"
echo ""

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "⚠️  PostgreSQL is not installed. Please install PostgreSQL >= 12"
    echo "   Download from: https://www.postgresql.org/download/"
    exit 1
fi

echo "✅ PostgreSQL version: $(psql --version)"
echo ""

# Setup Backend
echo "📦 Setting up Backend..."
cd Backend

if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cp .env.example .env
    echo "⚠️  Please edit Backend/.env with your database credentials"
else
    echo "✅ Backend .env already exists"
fi

echo "Installing Backend dependencies..."
npm install

echo ""
echo "✅ Backend setup complete!"
echo ""

# Setup Frontend
echo "📦 Setting up Frontend..."
cd ../Frontend

if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cp .env.example .env
else
    echo "✅ Frontend .env already exists"
fi

echo "Installing Frontend dependencies..."
npm install

echo ""
echo "✅ Frontend setup complete!"
echo ""

# Create database
echo "🗄️  Creating database..."
read -p "Enter PostgreSQL username (default: postgres): " db_user
db_user=${db_user:-postgres}

read -sp "Enter PostgreSQL password: " db_password
echo ""

read -p "Enter database name (default: weps_shipping_db): " db_name
db_name=${db_name:-weps_shipping_db}

# Update Backend .env
cd ../Backend
sed -i "s/DB_USER=.*/DB_USER=$db_user/" .env
sed -i "s/DB_PASSWORD=.*/DB_PASSWORD=$db_password/" .env
sed -i "s/DB_NAME=.*/DB_NAME=$db_name/" .env

echo ""
echo "✅ Configuration complete!"
echo ""

echo "🎉 Setup complete! Next steps:"
echo ""
echo "1. Create the database:"
echo "   createdb -U $db_user $db_name"
echo ""
echo "2. Start Backend (in one terminal):"
echo "   cd Backend"
echo "   npm run dev"
echo ""
echo "3. Start Frontend (in another terminal):"
echo "   cd Frontend"
echo "   npm run dev"
echo ""
echo "4. Open browser:"
echo "   http://localhost:5173"
echo ""
echo "Happy coding! 🚀"
