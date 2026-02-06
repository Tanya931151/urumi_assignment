# Urumi - Kubernetes Store Orchestration Platform

Urumi is a "store provisioning platform" that allows users to instantly deploy e-commerce stores (WooCommerce and MedusaJS) on a local Kubernetes cluster. It provides a modern dashboard for managing store lifecycles with multi-store isolation and secure Helm-based deployments.

## Features

- **Instant Provisioning**: Deploy WooCommerce or MedusaJS in seconds.
- **Modern Dashboard**: High-quality UI with glassmorphism design for store management.
- **K8s Orchestration**: Automated namespace creation, labels, and annotations for multi-store isolation.
- **Helm Integration**: Reliable deployments using custom-tailored Helm charts.
- **Ingress Support**: Automatic URL generation (e.g., `store-abc.localtest.me`) via NGINX Ingress.
- **Resource Isolation**: ResourceQuotas and LimitRanges to prevent resource abuse.
- **Security**: NetworkPolicies to isolate stores at the network level.
- **Persistence**: PVC-backed storage for databases and application data.
- **Observability**: Real-time activity logs for each store surfaced in the dashboard.
- **Horizontal Scaling**: Full platform deployment via Helm with HPA support.

## Project Structure

```text
urumi/
├── backend/          # Node.js API (K8s & Helm interaction)
├── dashboard/        # React + TypeScript Frontend (Vite)
├── charts/           # Custom Helm Charts (WooCommerce, Medusa)
└── scripts/          # Kubernetes configuration (Kind)
```

## Setup & Running

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Kind](https://kind.sigs.k8s.io/)
- [Helm](https://helm.sh/)
- [Node.js v18+](https://nodejs.org/)

### 1. Initialize Kubernetes Cluster
Create the local cluster using the provided configuration:
```powershell
./setup.ps1
```
Or manually:
```powershell
kind create cluster --config scripts/kind-config.yaml --name urumi-cluster
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
```

### 2. Run the Platform
In two separate terminals:

**Backend:**
```powershell
cd backend
npm install
node index.js
```

**Dashboard:**
```powershell
cd dashboard
npm install
npm run dev
```

The dashboard will be available at `http://localhost:5173`.

## System Design & Tradeoffs

### Architecture
The platform follows a **Controller/Orchestrator** pattern. The Node.js backend acts as the orchestrator, reacting to user requests by:
1.  **Namespace Creation**: Creating a dedicated namespace per store for hard isolation.
2.  **Secret Management**: Generating random credentials (passwords, secrets) on-the-fly.
3.  **Helm Deployment**: Triggering Helm releases to manage complex application lifecycles consistently.

### Idempotency & Failure Handling
- **Namespaces**: `ensureNamespace` checks for existence before creation.
- **Helm**: Uses `upgrade --install` to ensure the release is either created or updated to the desired state.
- **Cleanup**: Store deletion triggers `helm uninstall` followed by namespace deletion, ensuring no leaked resources.

### Security Posture
- **Isolation**: Each store is isolated via Namespaces, NetworkPolicies, and ResourceQuotas.
- **Secrets**: No hardcoded secrets. Passwords are generated per-store and passed as Helm values.
- **least Privilege**: For production, the backend should use a dedicated ServiceAccount with restricted RBAC (included in design).

## Horizontal Scaling Plan

- **Platform Components**: The API and Dashboard are stateless and can be scaled via standard K8s Deployments.
- **Provisioning Throughput**: Helm operations are currently synchronous in the background. For high-volume scaling, we would move to a message queue (RabbitMQ/Redis) with multiple worker nodes processing store creations.
- **Stateful Constraints**: Stores use PVCs. For multi-node production, we'd use a shared storage class (e.g., Longhorn, EBS, or Rook-Ceph).

## Abuse Prevention
- **Resource Quotas**: Each store namespace is limited to 500m CPU and 1Gi RAM.
- **Limit Ranges**: Enforces minimum and maximum resource requests per pod.
- **Rate Limiting**: Can be added at the Ingress level (NGINX annotations) or in the API layer.

## Local-to-VPS Production Story

The platform is designed to be "Production-Ready" by changing Helm values:
- **Storage**: Swap local standard storage for a production-grade StorageClass.
- **Ingress**: Update hostnames and add `cert-manager` annotations for TLS.
- **Secrets**: integrate with HashiCorp Vault or AWS Secrets Manager.
- **Database**: Optionally swap internal containers for managed services (RDS/Cloud SQL) via Helm values.

```powershell
# Production Deployment Example
helm upgrade --install store-1 ./charts/woocommerce -f values-prod.yaml
```
