# Infrastructure (ВОТ)

This file covers the ВОТ course (Virtualisation and Cloud Technologies) part of Deuce. Deuce is the shared project for БД, ООП and РС, and ВОТ grades how it is containerised, orchestrated and delivered:
- **Docker:** 25 points
- **Kubernetes:** 25 points
- **CI/CD:** 25 points
- **Defence:** 25 points

**Pass rules:**
- At least 50 points in total.
- At least **30% in each of Docker, Kubernetes and CI/CD**.
- A missing component means no final grade at all. All three must exist and work, even in a basic form.

The cluster is **local** (Minikube). Cloud hosting is not required for ВОТ.

---

## 1. Containers (Docker)

Three containers, each in its own service:

| Service | Image | Notes |
|---|---|---|
| `db` | own `db/Dockerfile`, `FROM postgres:16` + PostGIS package | PostGIS is needed for the distance to a game. `postgis/postgis` is a community image, not a Docker Official Image, so we build on the official `postgres:16` instead. |
| `backend` | own `backend/Dockerfile` | Spring Boot API |
| `frontend` | own `frontend/Dockerfile` | Next.js |

**Dockerfile rules:**
- **Backend, multi-stage:**
  - Build stage: `maven:3-eclipse-temurin-25` runs `./mvnw -DskipTests package`. Copy `pom.xml` first and resolve dependencies, so the dependency layer is cached.
  - Runtime stage: `eclipse-temurin:25-jre`, with only the jar.
- **Frontend, multi-stage:**
  - Stage 1: `deps` (`npm ci`).
  - Stage 2: `build` (`next build` with `output: "standalone"` in `next.config`).
  - Stage 3: runtime, `node:24-alpine`, with only `.next/standalone`, `.next/static` and `public`.
- **Non-root:** every runtime stage runs as a non-root user (`USER`). This is a bonus point.
- **`.dockerignore`:**
  - Backend: `target/`, `.git`, `.idea`, `*.log`, `.env`.
  - Frontend: `node_modules`, `.next`, `.git`, `*.log`, `.env*`.
- **No secrets in images:** all config comes from environment variables at runtime.

**`docker-compose.yml`** (local development; 5 points):
- The three services above on a custom network, `deuce-net`.
- A named volume `pgdata` mounted at `/var/lib/postgresql/data`.
- `backend` uses `depends_on: db` with `condition: service_healthy`, and `db` has a `pg_isready` healthcheck.
- Values come from `.env` (git-ignored). `.env.example` lists the variable names.

---

## 2. Kubernetes

All manifests live in `k8s/` as plain YAML, applied with `kubectl apply -f k8s/`.

```
k8s/
  namespace.yaml        namespace "deuce"
  configmap.yaml        non-secret config
  secret.example.yaml   names only; the real secret is created by hand / by CI, never committed
  db-pv.yaml            PersistentVolume (hostPath) for Minikube
  db-pvc.yaml           PersistentVolumeClaim
  db-statefulset.yaml   Postgres StatefulSet, mounts the PVC
  db-service.yaml       ClusterIP (headless) "db"
  backend-deployment.yaml
  backend-service.yaml  ClusterIP "backend"
  frontend-deployment.yaml
  frontend-service.yaml ClusterIP "frontend"
  ingress.yaml          deuce.local: "/" → frontend, "/api" → backend (minikube ingress addon)
```

**Workloads:**
- The database is a **StatefulSet** with 1 replica.
- The backend and frontend are **Deployments**, each with 2 replicas and the `RollingUpdate` strategy (`maxUnavailable: 0`).
- The backend has a readiness probe and a liveness probe on Spring Actuator `/actuator/health`. Without readiness probes, the rolling update in the live demo is not clean.
- Every pod has resource requests and limits.

**ConfigMap:**
- `SPRING_PROFILES_ACTIVE`
- `DB_HOST=db`, `DB_PORT`, `DB_NAME`
- `NEXT_PUBLIC_API_URL`
- `APP_BASE_URL`
- `GOOGLE_CLIENT_ID` (public; Google sign-in needs no client secret)

**Secret:**
- `DB_USER`, `DB_PASSWORD`
- `JWT_SECRET`

Pods read these through `envFrom` / `secretKeyRef`. **No password appears in code, in `application.yml` or in a Deployment file.** `application.yml` only has `${DB_PASSWORD}`-style placeholders.

**Storage:**
- The PV and PVC hold the Postgres data.
- Test before the defence: `kubectl delete pod db-0` → the pod comes back → the rows are still there.

**Flyway** runs on backend startup, so a fresh database gets the schema on its own. Re-running it against existing data is a no-op.

---

## 3. CI/CD (GitHub Actions)

`.github/workflows/ci-cd.yml` runs on `push` and `pull_request` to `main`. On a PR it only runs the build and tests. On a push to `main` it runs everything.

| Job | Runner | Steps |
|---|---|---|
| `build-test` | GitHub-hosted `ubuntu-latest` | `./mvnw verify` (unit + Testcontainers integration tests; Docker is available there), then `npm ci && npm run lint && npm run build` for the frontend |
| `containerize-push` | GitHub-hosted | Log in to **GHCR** with `GITHUB_TOKEN`. Build the three images and push them as `ghcr.io/<owner>/deuce-backend:<commit-sha>` (plus `:latest`), and the same for `deuce-frontend` and `deuce-db` |
| `deploy` | **self-hosted runner on the laptop** (it can reach Minikube) | `kubectl apply -f k8s/`, then `kubectl -n deuce set image deployment/backend backend=…:<sha>` (same for frontend), then `kubectl rollout status` for each |

**Notes:**
- `deploy` needs `build-test` and `containerize-push` (`needs:`) and runs only on `main`.
- The self-hosted runner is the GitHub Actions runner installed as a service on the laptop, with `kubectl` pointed at Minikube.
- If the GHCR packages are private, the cluster needs an `imagePullSecret`. Otherwise make the packages public.
- The Kubernetes Secret is created once by hand (`kubectl create secret generic deuce-secrets --from-env-file=.env`). It is never committed.

---

## 4. Defence checklist

The live demo:
1. Change something visible (a UI text or an API response) → `git push`.
2. Show the pipeline: build/test → push (the image tag is the commit SHA) → deploy.
3. `kubectl -n deuce get pods -w`: the rolling update replaces the pods one by one.
4. `kubectl logs`, `kubectl describe pod`, and the env vars inside the pod (`kubectl exec … -- env`), showing that the values come from the ConfigMap and the Secret.
5. Delete the DB pod → it comes back → the data is still there.
6. Explain the three layers (Docker → K8s → CI/CD) and why each choice was made: StatefulSet vs Deployment, ClusterIP vs Ingress, why the runner is self-hosted, why images are tagged by SHA.

Rehearse the full flow end to end at least once before the defence.

---

## 5. Build order

1. Dockerfiles + `.dockerignore` + `docker-compose.yml`, as soon as the backend and frontend skeletons exist (week 1).
2. The GitHub Actions `build-test` and `containerize-push` jobs (week 1–2).
3. Minikube + the `k8s/` manifests, deployed by hand first (week 2).
4. The self-hosted runner + the `deploy` job, so the full push-to-cluster flow works (week 2–3).
5. Rehearse the defence checklist (week 4).
