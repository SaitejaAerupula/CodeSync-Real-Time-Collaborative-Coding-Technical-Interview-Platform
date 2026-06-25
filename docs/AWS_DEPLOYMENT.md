# AWS Deployment Guide for CodeSync

This guide covers deploying CodeSync to AWS using ECS, RDS, and Application Load Balancer.

## Architecture Overview

```
Internet → ALB → ECS (Frontend + Backend) → RDS MySQL
                    ↓
              ElastiCache (optional, for Socket.IO scaling)
```

## Prerequisites

- AWS CLI configured with appropriate permissions
- Docker installed locally
- Domain name (optional, for HTTPS)

## 1. Database — Amazon RDS

1. Create an RDS MySQL 8.0 instance:
   - Instance class: `db.t3.micro` (dev) or `db.t3.medium` (prod)
   - Storage: 20 GB gp3
   - Multi-AZ: enabled for production
   - VPC security group: allow inbound 3306 from ECS security group only

2. Run the schema migration:
   ```bash
   mysql -h <rds-endpoint> -u admin -p < backend/database/schema.sql
   ```

3. Seed demo data (optional):
   ```bash
   cd backend && DB_HOST=<rds-endpoint> npm run seed
   ```

## 2. Container Registry — Amazon ECR

```bash
# Create repositories
aws ecr create-repository --repository-name codesync-backend
aws ecr create-repository --repository-name codesync-frontend

# Login
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Build and push
docker build -t codesync-backend ./backend
docker tag codesync-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/codesync-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/codesync-backend:latest

docker build -t codesync-frontend ./frontend
docker tag codesync-frontend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/codesync-frontend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/codesync-frontend:latest
```

## 3. ECS Fargate Cluster

### Backend Task Definition

```json
{
  "family": "codesync-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [{
    "name": "backend",
    "image": "<account-id>.dkr.ecr.us-east-1.amazonaws.com/codesync-backend:latest",
    "portMappings": [{ "containerPort": 5000 }],
    "environment": [
      { "name": "NODE_ENV", "value": "production" },
      { "name": "PORT", "value": "5000" },
      { "name": "DB_HOST", "value": "<rds-endpoint>" },
      { "name": "DB_PORT", "value": "3306" },
      { "name": "DB_NAME", "value": "codesync" },
      { "name": "DB_USER", "value": "codesync" },
      { "name": "CLIENT_URL", "value": "https://yourdomain.com" }
    ],
    "secrets": [
      { "name": "DB_PASSWORD", "valueFrom": "arn:aws:secretsmanager:..." },
      { "name": "JWT_SECRET", "valueFrom": "arn:aws:secretsmanager:..." }
    ],
    "healthCheck": {
      "command": ["CMD-SHELL", "wget -qO- http://localhost:5000/api/health || exit 1"],
      "interval": 30,
      "timeout": 5,
      "retries": 3
    }
  }]
}
```

### Frontend Task Definition

- Image: `codesync-frontend:latest`
- Port: 80
- CPU: 256, Memory: 512

## 4. Application Load Balancer

1. Create ALB in public subnets
2. Target groups:
   - `codesync-frontend-tg` → port 80 (default route `/`)
   - `codesync-backend-tg` → port 5000 (path `/api/*` and `/socket.io/*`)
3. Enable sticky sessions on backend target group (required for Socket.IO)
4. Configure HTTPS listener with ACM certificate

### ALB Rules

| Priority | Path | Target |
|----------|------|--------|
| 1 | `/api/*` | backend-tg |
| 2 | `/socket.io/*` | backend-tg |
| default | `/*` | frontend-tg |

## 5. Secrets Manager

Store sensitive values in AWS Secrets Manager:

```bash
aws secretsmanager create-secret --name codesync/jwt-secret --secret-string "your-production-jwt-secret"
aws secretsmanager create-secret --name codesync/db-password --secret-string "your-db-password"
```

## 6. Environment Variables (Production)

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `CLIENT_URL` | `https://yourdomain.com` |
| `DB_HOST` | RDS endpoint |
| `DB_PORT` | `3306` |
| `DB_USER` | `codesync` |
| `DB_PASSWORD` | From Secrets Manager |
| `DB_NAME` | `codesync` |
| `JWT_SECRET` | From Secrets Manager |
| `JWT_EXPIRES_IN` | `7d` |

## 7. Socket.IO Scaling (Optional)

For multi-instance Socket.IO, add Redis adapter:

```bash
npm install @socket.io/redis-adapter redis
```

Configure ElastiCache Redis cluster and update `backend/src/server.js` to use the Redis adapter.

## 8. CI/CD with GitHub Actions

```yaml
name: Deploy to AWS
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      - uses: aws-actions/amazon-ecr-login@v2
      - run: |
          docker build -t codesync-backend ./backend
          docker push ...
          aws ecs update-service --cluster codesync --service backend --force-new-deployment
```

## 9. Monitoring

- **CloudWatch Logs**: ECS task logging
- **CloudWatch Alarms**: CPU, memory, 5xx errors
- **X-Ray**: Distributed tracing (optional)
- **RDS Performance Insights**: Database monitoring

## 10. Security Checklist

- [ ] Use HTTPS everywhere (ACM + ALB)
- [ ] Store secrets in AWS Secrets Manager
- [ ] RDS in private subnet, no public access
- [ ] Security groups: least privilege
- [ ] Enable WAF on ALB
- [ ] Rotate JWT secret periodically
- [ ] Enable RDS encryption at rest
- [ ] Use IAM roles for ECS tasks (not access keys)

## Estimated Monthly Cost (us-east-1)

| Service | Dev | Production |
|---------|-----|------------|
| RDS db.t3.micro | ~$15 | — |
| RDS db.t3.medium | — | ~$60 |
| ECS Fargate (2 tasks) | ~$30 | ~$60 |
| ALB | ~$20 | ~$20 |
| **Total** | **~$65** | **~$140** |
