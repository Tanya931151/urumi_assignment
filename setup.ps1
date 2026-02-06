# Urumi Setup Script for Windows

Write-Host "🚀 Starting Urumi Platform Setup..." -ForegroundColor Cyan

# 1. Create Kind Cluster
Write-Host "Creating Kind cluster..." -ForegroundColor Yellow
kind create cluster --config scripts/kind-config.yaml --name urumi-cluster

# 2. Install Ingress
Write-Host "Installing NGINX Ingress Controller..." -ForegroundColor Yellow
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
Write-Host "Waiting for Ingress Controller..." -ForegroundColor Yellow
kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/component=controller --timeout=120s

# 3. Install Dependencies
Write-Host "Installing Backend dependencies..." -ForegroundColor Yellow
Set-Location backend
npm install
Set-Location ..

Write-Host "Installing Dashboard dependencies..." -ForegroundColor Yellow
Set-Location dashboard
npm install
Set-Location ..

Write-Host "✅ Setup Complete!" -ForegroundColor Green
Write-Host "To run the platform:" -ForegroundColor Cyan
Write-Host "1. In one terminal: cd backend; node index.js"
Write-Host "2. In another terminal: cd dashboard; npm run dev"
