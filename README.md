# CI/CD Pipeline

A small Node/Express URL shortener, built to showcase a complete CI/CD pipeline: automated checks, a security gate, container publishing, staged deploys, a manual approval and automatic rollback.

## Pipeline

PR opened -> test -> build + Trivy scan -> merge -> publish to GHCR -> deploy staging -> verify staging -> manual approval -> deploy production -> verify -> rollback on failure

![Full green run](docs/green-run.png)

## What each stage does

- **Test**: Jest + Supertest on every PR.
- **Build + Trivy**: builds the Docker image and fails on CRITICAL/HIGH vulnerabilities.
- **Publish**: pushes the image to GitHub Container Registry, tagged with the commit SHA.
- **Staging**: deploys to Render, then polls `/version` until it returns the new commit SHA.
- **Approval**: production waits for a required reviewer.
- **Production**: deploys the same image, verifies it, and redeploys the previous SHA if verification fails.

## Proof it works

### Failing tests block the merge
![Red tests](docs/pr-red-tests.png)
![Merge blocked](docs/merge-blocked.png)

### Trivy blocks a vulnerable image
![Trivy fail](docs/trivy-fail.png)

### Images in GHCR
![Package](docs/ghcr-package.png)

### Manual approval gate
![Approval](docs/approval-gate.png)

### Version check on both environments
![Staging version](docs/version-staging.png)
![Production version](docs/version-production.png)

### Automatic rollback
A deliberately broken release failed verification and the rollback step ran automatically.

![Rollback](docs/rollback-run.png)

## Stack

Node.js, Express, Jest, Docker, GitHub Actions, Trivy, GHCR, Render.

## Lessons learned

- A check only blocks merges if it is in the ruleset's required list.
- Admin bypass on the production environment skips the approval gate, so I turned it off.
- Rollback only helps if the previous version is actually good.
## Phase 2: GitOps and canary releases


The pipeline also drives a local Kubernetes cluster (kind) using GitOps.

- After every merge to main, an `update-manifest` job writes the new commit SHA into `k8s/app.yaml` and pushes it to a `gitops` branch.
- Argo CD watches that branch and keeps the cluster matching it, so nobody runs `kubectl apply` by hand.
- The app runs as an Argo Rollouts canary: a new version gets about a third of the pods, then two thirds, then all of them, with a pause between each step.
![Canary rollout, Argo CD synced, new image running](docs/canary-rollout.png)