#!/bin/bash
cd "$(dirname "$0")"

echo "==========================================="
echo "   Iniciando AutoService Management Pro    "
echo "==========================================="
echo "Aguarde enquanto o sistema é carregado..."
echo ""

# Fallback in case they don't have nvm/node in the typical GUI path
export PATH=$PATH:/usr/local/bin:/opt/homebrew/bin:~/.nvm/versions/node/$(ls ~/.nvm/versions/node 2>/dev/null | tail -n 1)/bin

npm run dev
