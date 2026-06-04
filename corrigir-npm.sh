#!/bin/bash

echo "🚀 Iniciando faxina e diagnóstico do NPM/Rede..."
echo "------------------------------------------------"

# 1. Removendo proxies antigos do NPM que bloqueiam conexões caseiras
echo "🧹 Removendo possíveis travas de proxy do NPM..."
npm config rm proxy
npm config rm https-proxy
npm config delete registry

# 2. Limpando cache do NPM
echo "🧽 Limpando cache do NPM..."
npm cache clean --force

# 3. Resetando o DNS do macOS (pode pedir sua senha do Mac)
echo "🌐 Resetando o cache de DNS do macOS (digite a senha do seu Mac se solicitado)..."
sudo killall -HUP mDNSResponder

echo "------------------------------------------------"
echo "🔍 Testando conectividade com o servidor do NPM..."

# 4. Testando ping no registro do NPM
if ping -c 3 registry.npmjs.org > /dev/null 2>&1; then
    echo "✅ Sucesso! Sua máquina consegue enxergar o servidor do NPM."
    echo "🔄 Tentando rodar o 'npm install' automaticamente agora..."
    echo "------------------------------------------------"
    npm install
else
    echo "❌ Erro: O servidor do NPM continua inacessível."
    echo "👉 Verifique se seu Wi-Fi/cabo de rede está funcionando ou tente reiniciar o roteador."
fi
