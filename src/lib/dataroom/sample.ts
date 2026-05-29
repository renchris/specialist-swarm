import type { SwarmDocument } from "@/lib/swarm/types";

export const HELIOS_LABS_DATAROOM: SwarmDocument[] = [
  {
    id: "inventory-stack",
    title: "Inventory & Stack",
    kind: "doc",
    source: "engineering/inventory.md",
    content: `# Helios Labs — Repository & Service Inventory
**Classification: Internal / Data Room — Series B TDD**
**Last updated: 2026-05-15**
**Owner: Platform Engineering (Rohan Mehta)**

---

## Monorepo Structure

All production code lives in \`github.com/helioslabs/helios\` (private). Submodules: none. Package management: pnpm 9.4.0 (Node services), Go modules (go 1.23.4), uv 0.4.18 (Python services). CI: GitHub Actions on GitHub Enterprise Cloud (GHEC). Artifact registry: AWS ECR (primary), GCR (secondary). Merge strategy: squash-and-merge to \`main\`; feature branches named \`<team>/<ticket>/<slug>\`.

\`\`\`
helios/
  apps/
    gateway/          TypeScript / Node 22 / Bun 1.1.34 edge runtime
    control-plane/    Go 1.23.4
    model-server/     Python 3.12.4 + FastAPI 0.115.2
    scheduler/        Go 1.23.4
    billing-api/      TypeScript / Node 22
    dashboard/        Next.js 15.3.1 / React 19.1.0
  libs/
    proto/            Protobuf 27.2, gRPC 1.65.1
    shared-types/     TypeScript
    observability/    OpenTelemetry SDK wrappers
  infra/
    terraform/        Terraform 1.9.6, provider aws ~> 5.50
    k8s/              Kustomize 5.4.1 + ArgoCD 2.11.3
    helm/             Helm 3.15.3
\`\`\`

---

## Service Inventory

| Service | Language / Runtime | Owns | Replicas (prod) | External deps |
|---|---|---|---|---|
| helios-gateway | TypeScript, Bun 1.1.34 | Routing, auth, rate-limit | 12 (3 AZs) | Redis 7.2.5 (ElastiCache), Datadog |
| helios-control-plane | Go 1.23.4 | Fleet mgmt, scheduling, config | 3 | Postgres 16.3 (RDS), Temporal 1.25.1 |
| helios-model-server | Python 3.12.4 | Inference, tokenization, batching | 6–48 (autoscaled) | S3, vLLM 0.5.3, Ray 2.32.0 |
| helios-router | Go 1.23.4 | Load routing, shard selection | 6 | Redis 7.2.5, control-plane gRPC |
| helios-shard-manager | Go 1.23.4 | GPU shard lifecycle, LoRA swaps | 2 | control-plane gRPC, EKS node pool API |
| helios-billing-api | TypeScript, Node 22 | Metering, invoice gen | 2 | Postgres 16.3, Stripe 14.x |
| helios-dashboard | Next.js 15.3.1 | Customer UI, analytics | 2 | billing-api, control-plane REST |
| helios-worker | Go 1.23.4 | Temporal activities | 4 | Temporal, S3, Postgres |
| helios-collector | Python 3.12.4 | Prompt/response logging, PII redaction | 2 | Kafka 3.7.0 (MSK), S3 |

---

## Cloud Accounts

| Account alias | Provider | Purpose | Monthly spend (Apr 2026) |
|---|---|---|---|
| helios-prod-us-east-1 | AWS | Primary production | $284,400 |
| helios-prod-eu-west-1 | AWS | EU residency customers (3 contracts) | $41,200 |
| helios-dr | AWS | Targeted DR storage (S3 only, no active compute) | $3,100 |
| helios-gcp-prod | GCP | GPU overflow burst (g2-standard-96 pool) | $67,800 |
| helios-staging | AWS | Staging + load test | $22,100 |
| helios-dev | AWS | Developer sandboxes | $9,400 |

Note: helios-dr account hosts S3 cross-region replication targets for model artifacts but no standing EKS cluster — recovery into this region has not been drilled end-to-end since February 2026.

---

## Third-Party SaaS

| Vendor | Purpose | Tier | Annual contract |
|---|---|---|---|
| GitHub Enterprise Cloud | Source control, CI | Enterprise | $68,000 |
| Datadog | Metrics, logs, APM, synthetics | Pro + APM | $214,000 |
| PagerDuty | Alerting, on-call scheduling | Business | $31,200 |
| Temporal Cloud | Workflow engine | Scale | $48,000 |
| Stripe | Billing / invoicing | Custom | $0 (% of rev) |
| LaunchDarkly | Feature flags | Enterprise | $22,000 |
| Snyk | Dependency + container scanning | Business | $19,500 |
| Vanta | SOC2 compliance automation | Growth | $28,000 |
| Teleport | Bastion / SSH access | Enterprise | $41,000 |
| 1Password Teams | Secrets (developer) | Teams | $6,200 |

---

## Key Dependency Versions (Production Pinned)

| Library / Framework | Version | Notes |
|---|---|---|
| vLLM | 0.5.3 | Pinned; 0.6.x blocked on CUDA 12.5 compat testing |
| Ray | 2.32.0 | Ray Serve used for batching |
| FastAPI | 0.115.2 | |
| Temporal Go SDK | 1.28.0 | |
| OpenTelemetry (Go) | 1.28.0 | |
| OpenTelemetry (TS) | 0.52.1 | |
| pg (Node) | 8.12.0 | |
| pgx (Go) | 5.6.0 | |
| SQLAlchemy | 2.0.31 | |
| Alembic | 1.13.2 | |
| Prisma | 5.16.1 | billing-api only |
| Zod | 3.23.8 | |

---

## Bus Factor Table

| Service / Domain | Primary owner | Backup (partial) | Risk level | Notes |
|---|---|---|---|---|
| helios-shard-manager | Daniel Osei | None identified | **HIGH** | LoRA hot-swap logic is ~4,200 lines of undocumented Go; Daniel authored 94% of commits since inception |
| GPU autoscaler (EKS Karpenter config) | Priya Nair | Rohan Mehta (infra, not GPU) | **HIGH** | Karpenter node templates and bin-packing heuristics undocumented; Priya is primary on-call for GPU pool |
| helios-collector PII redaction pipeline | Marcus Webb | — | **MEDIUM** | Single author; no design doc; regex-based redaction patterns not reviewed externally |`,
  },
  {
    id: "architecture-overview",
    title: "Architecture Overview",
    kind: "memo",
    source: "architecture/overview.md",
    content: `# Helios Labs — Architecture Overview
**Classification: Internal / Data Room — Series B TDD**
**Version: 1.4.2 | Last updated: 2026-05-08**
**Owner: Arjun Krishnaswamy (CTO) + Rohan Mehta (Platform)**

---

## Purpose

This document describes the logical and physical architecture of the Helios distributed inference platform as of May 2026. It is intended for technical due diligence audiences and prospective infrastructure partners.

---

## Design Goals

1. Sub-800ms p99 inference latency for up to 30B parameter open-weight models under peak enterprise concurrency (~4,200 simultaneous sessions across all tenants).
2. Tenant isolation at the request level without per-tenant GPU allocation (shared pool with logical shard boundaries).
3. Multi-cloud burst: AWS us-east-1 primary; GCP us-central1 GPU overflow when AWS GPU capacity is constrained.
4. LoRA adapter hot-swap in under 2 seconds without request interruption.

---

## Logical Architecture (Block Diagram)

\`\`\`
Customer Application
        |
        | HTTPS (mTLS optional, enforced for Enterprise tier)
        v
+---------------------+
|   helios-gateway    |  Bun 1.1.34 edge runtime, 12 replicas
|  (auth, rate-limit, |  JWT validation + API key -> tenant ID
|   request shaping)  |  Redis: token bucket rate-limit state
+--------+------------+
         | gRPC / proto3
         v
+---------------------+
|   helios-router     |  Go, 6 replicas
|  (shard selection,  |  Consistent hash ring on (tenant_id, model_slug)
|   load balancing)   |  Redis: live shard health + queue depth
+--------+------------+
         | gRPC (internal cluster)
         v
+-------------------------------------------------+
|            helios-model-server pool             |
|   (Python / vLLM 0.5.3 / Ray Serve 2.32.0)      |
|                                                 |
|  +----------+  +----------+  +----------+       |
|  | shard-0  |  | shard-1  |  | shard-N  |  ...  |
|  | A100 x2  |  | A100 x2  |  | A100 x2  |       |
|  +----+-----+  +----------+  +----------+       |
|       |                                         |
|  LoRA adapter loaded from S3 on shard warm      |
+-------+-----------------------------------------+
        |
        | (response stream, token-by-token SSE)
        |
        +------------------------------------------>  S3: prompt/response archive
        |                                              (helios-collector async)
        v
+---------------------+
|   Redis 7.2.5       |  ElastiCache cluster mode, 6 shards
|   (soft KV cache,   |  KV cache: recent logit states (TTL 300s)
|    rate-limit state, |  Rate-limit counters (TTL 60s)
|    shard health)    |  No persistence (maxmemory-policy allkeys-lru)
+---------------------+

Orthogonal control path:

+---------------------+    +---------------------+
| helios-control-plane|<-->|  Temporal Cloud     |
| (Go, fleet mgmt,    |    |  (workflow engine,  |
|  scheduling, config) |    |   model deployments,|
|                     |    |   rollouts)         |
+--------+------------+    +---------------------+
         |
         +-- Postgres 16.3 (RDS Multi-AZ): tenant config, model registry,
         |   billing events, audit log
         |
         +-- helios-shard-manager (Go): LoRA swap orchestration,
             GPU node lifecycle, Karpenter node pool signals
\`\`\`

---

## Request Path (Narrative)

**Step 1 — TLS Termination & Auth (helios-gateway)**
Inbound HTTPS terminates at helios-gateway running on Bun 1.1.34. The gateway validates either a JWT (dashboard sessions) or an HMAC-signed API key issued at customer onboarding. Tenant ID is extracted and stamped as a gRPC metadata header \`x-helios-tenant-id\` on all downstream calls. API key lookup is served from a Redis hash with a 30-second TTL backed by Postgres; keys are never stored in application memory longer than one event loop tick.

Rate limiting uses a token bucket per tenant per minute stored in Redis. Burst allowance is 2x the contracted tier ceiling for up to 15 seconds. Requests exceeding the bucket are rejected with HTTP 429 and a \`retry-after\` header computed from the bucket drain time.

**Step 2 — Shard Selection (helios-router)**
The router maintains a consistent hash ring mapping \`(tenant_id || model_slug)\` to a shard ID. Ring membership is refreshed from Redis every 500ms and from the control plane gRPC stream on membership-change events. The router selects the lowest-queue-depth shard among the top-3 consistent-hash candidates, providing a probabilistic load spread without full coordination overhead. Queue depth is reported by each model-server shard via a push heartbeat to Redis every 250ms.

**Step 3 — Inference (helios-model-server)**
Each shard runs vLLM 0.5.3 under Ray Serve. The shard holds exactly one base model weight in VRAM (typically Llama-3.1-70B-Instruct or Mistral-7B-Instruct-v0.3) and up to 8 LoRA adapters hot-loaded from S3. Adapter selection is driven by the \`x-helios-adapter-id\` metadata field. If the requested adapter is not resident, the shard-manager is signaled via gRPC to initiate a hot-swap (average observed: 1.4 seconds, p99 2.1 seconds). Tokens stream back to the gateway via server-sent events (SSE) proxied over the internal gRPC stream.

**Step 4 — Async Side-Effects**
Prompt text and response tokens are asynchronously forwarded to helios-collector, which applies regex-based PII redaction before writing Parquet files to \`s3://helios-logs-prod/\`. The collector uses Kafka (MSK) as a durable buffer. Billing events (token counts by tenant and model class) are written to Postgres via helios-worker Temporal activities, which also handle invoice generation triggers.

**Step 5 — KV Cache Lookup (Redis)**
For identical prompt prefixes (common in multi-turn enterprise chat), the gateway checks a SHA-256 keyed Redis entry before routing to the model server. Cache hit rate observed at approximately 11% across all traffic (higher—around 27%—for customers using Helios's system-prompt pinning feature). Redis persistence is disabled; a full ElastiCache cluster restart would drop all cached states, increasing effective latency for 5–10 minutes until the cache warms. This is an accepted operational risk documented in the Q1 2026 risk register.

---

## Multi-Cloud Burst

AWS us-east-1 hosts the primary EKS cluster (eks-helios-prod, Kubernetes 1.30.4). When the GPU node pool utilization exceeds 85% for more than 90 seconds, Karpenter provisions additional g5.48xlarge instances (8x A100 80GB). Provisioning typically takes 4–7 minutes. If the AWS GPU quota is exhausted (observed twice in Q1 2026 during customer launches), helios-control-plane triggers a GCP burst: GKE Autopilot cluster (gke-helios-burst) spins g2-standard-96 nodes and model-server pods are deployed via ArgoCD targeting the GCP cluster. Cross-cloud request routing is handled by the router's shard-health refresh, which treats GCP shards as equal-weight candidates. Latency to GCP shards from the AWS-resident gateway adds approximately 12–18ms RTT.

---

## Known Architectural Gaps

- **Single-region failover**: No active-active or warm-standby EKS cluster in a second AWS region. The \`helios-dr\` account holds S3 replicas but no compute. RTO for a full us-east-1 AZ failure is estimated at 35–50 minutes based on the February 2026 tabletop exercise, which is outside the 99.95% SLO window for any outage lasting longer than 26 minutes per month.
- **Control plane as single pane**: helios-control-plane is deployed in 3 replicas with a single Postgres primary. A prolonged Postgres primary failure would halt model deployments and configuration updates but not in-flight inference (routers cache last-known shard state for 120 seconds).`,
  },
  {
    id: "data-and-storage",
    title: "Data & Storage",
    kind: "spec",
    source: "data/lifecycle.md",
    content: `# Helios Labs — Data & Storage Specification
**Classification: Internal / Data Room — Series B TDD**
**Version: 2.1.0 | Last updated: 2026-05-12**
**Owner: Marcus Webb (Data Platform) + Selin Çelik (Legal/Compliance)**

---

## Overview

This document describes how Helios Labs stores, retains, and protects all data classes: model artifacts, customer prompts and responses, structured application data, and operational telemetry. It is intended to support due diligence, compliance assessments, and data processing agreement (DPA) negotiations.

---

## Model Artifacts (S3)

All base model weights and LoRA adapters are stored in \`s3://helios-models-prod/\` (AWS us-east-1, S3 Standard storage class). The bucket uses S3 Versioning and S3 Object Lock (Compliance mode, 90-day retention) for all adapter objects to prevent accidental deletion during hot-swap operations.

**Bucket layout:**
\`\`\`
s3://helios-models-prod/
  base/
    llama-3.1-70b-instruct/    sha256: d4f2...  (sharded, 140 GB)
    llama-3.1-8b-instruct/     sha256: 9a1c...  (32 GB)
    mistral-7b-instruct-v0.3/  sha256: 8b3e...  (28 GB)
    qwen2.5-72b-instruct/      sha256: 1f7a...  (144 GB)
  adapters/
    <tenant_id>/
      <adapter_slug>/
        <version>/             config.json, adapter_model.safetensors
\`\`\`

**IAM access pattern**: A single IAM role, \`HeliosModelArtifactReader\`, is used by all model-server pods across all EKS node groups. This role grants \`s3:GetObject\` and \`s3:ListBucket\` on \`s3://helios-models-prod/*\`. The role is not scoped to individual tenant adapter prefixes. This means any model-server pod can read any tenant's LoRA adapter if it knows the path. Path confidentiality is enforced only at the application layer (control-plane validates adapter ownership before issuing the S3 path to a shard). A tenant-scoped IAM policy per-adapter-prefix is on the Q3 2026 security roadmap.

Cross-region replication to \`s3://helios-models-dr/\` (us-west-2, helios-dr account) runs with a 15-minute replication SLA per AWS CRR metrics. Replication lag is monitored via a Datadog custom metric (\`aws.s3.replication_latency_max\`).

---

## Customer Prompts & Responses

**Collection**: helios-collector receives a copy of every prompt and response via Kafka topic \`inference.completions.raw\` (MSK, 3 brokers, RF=3). Collector applies PII redaction (regex patterns covering SSN, credit card numbers, email addresses, US phone numbers) before writing to S3.

**Retention by contract tier:**

| Tier | Prompt/response retention | Purpose |
|---|---|---|
| Starter | 7 days (S3, then deleted) | Debugging only |
| Growth | 30 days (S3 Standard) | Usage analytics, debugging |
| Enterprise | 90 days default; configurable 0–365 days per DPA | Audit, fine-tuning pipeline |
| Regulated (3 customers) | 365 days; WORM via S3 Object Lock | Contractual / regulatory |

Prompts are stored as Parquet files partitioned by \`(tenant_id, date, hour)\` in \`s3://helios-logs-prod/\`. Encryption at rest uses AWS KMS (CMK \`arn:aws:kms:us-east-1:481920374651:key/mrk-7f3c...\`). Customer tenants can optionally provide their own KMS key (BYOK); currently 6 enterprise customers use BYOK.

**Deletion pipeline**: A Temporal workflow (\`PromptRetentionReaper\`, defined in \`helios/worker/workflows/retention.go\`) runs daily at 02:00 UTC. It queries Postgres for tenant retention config and issues S3 lifecycle delete requests. The workflow does not yet delete Kafka offsets for expired records — raw unredacted events may persist in MSK for up to 7 days beyond the application-layer deletion window. This gap is tracked in Vanta as control \`DC-014 (open)\`.

---

## Postgres Schema (helios-prod, RDS PostgreSQL 16.3)

Database: \`helios_production\`. 14 tables total. Key tables:

**\`tenants\`**
Stores one row per customer. Columns: \`id UUID PK\`, \`name TEXT\`, \`slug TEXT UNIQUE\`, \`tier ENUM('starter','growth','enterprise','regulated')\`, \`kms_key_arn TEXT NULLABLE\`, \`prompt_retention_days INT DEFAULT 30\`, \`created_at TIMESTAMPTZ\`, \`deleted_at TIMESTAMPTZ NULLABLE\`. Soft deletes only; no hard-delete path currently exists.

**\`api_keys\`**
\`id UUID PK\`, \`tenant_id UUID FK tenants.id\`, \`key_hash BYTEA\` (SHA-256 of raw key, stored only as hash), \`name TEXT\`, \`scopes TEXT[]\`, \`last_used_at TIMESTAMPTZ\`, \`expires_at TIMESTAMPTZ NULLABLE\`, \`revoked_at TIMESTAMPTZ NULLABLE\`. No key rotation automation; oldest active key was created 2023-11-04.

**\`model_deployments\`**
\`id UUID PK\`, \`tenant_id UUID FK\`, \`model_slug TEXT\`, \`adapter_id TEXT NULLABLE\`, \`status ENUM('pending','active','draining','failed')\`, \`shard_ids TEXT[]\`, \`deployed_at TIMESTAMPTZ\`, \`config JSONB\`. The \`config JSONB\` column stores per-deployment overrides (temperature defaults, context window limits, safety filter toggles). No schema validation on \`config\` at the DB layer; validation is application-side only.

**\`billing_events\`**
\`id UUID PK\`, \`tenant_id UUID FK\`, \`deployment_id UUID FK\`, \`period_start TIMESTAMPTZ\`, \`period_end TIMESTAMPTZ\`, \`input_tokens BIGINT\`, \`output_tokens BIGINT\`, \`model_class ENUM('7b','13b','70b','72b')\`, \`unit_cost_usd NUMERIC(12,6)\`, \`created_at TIMESTAMPTZ\`. No index on \`(tenant_id, period_start)\` — full scans occur for invoice generation on large tenants. Index creation is scheduled for the next maintenance window (2026-06-07).

**\`audit_log\`**
\`id BIGSERIAL PK\`, \`actor_type ENUM('user','service','system')\`, \`actor_id TEXT\`, \`action TEXT\`, \`resource_type TEXT\`, \`resource_id TEXT\`, \`metadata JSONB\`, \`created_at TIMESTAMPTZ\`. Append-only by convention (no DELETE grants on this table for application roles). Retained indefinitely; table is 4.1 GB as of May 2026.

---

## Redis Usage Pattern

Redis 7.2.5, ElastiCache cluster mode, 6 shards, 3 replicas per shard (r7g.2xlarge nodes, 52 GB RAM each). Maxmemory policy: \`allkeys-lru\`. **Persistence (RDB and AOF) is disabled.**

| Key space | TTL | Contents |
|---|---|---|
| \`rl:{tenant_id}:{model_slug}\` | 60s | Token bucket counter (rate limiting) |
| \`shard:health:{shard_id}\` | 750ms | Queue depth, GPU utilization, adapter inventory |
| \`kvcache:{sha256(prompt_prefix)}\` | 300s | Serialized KV logit cache blob |
| \`session:{session_id}\` | 3600s | Multi-turn conversation context window |
| \`apikey:{key_hash_prefix}\` | 30s | Tenant ID lookup cache |

Cluster memory usage at peak: 68% of 312 GB total (approximately 212 GB). At current MoM growth rate (8%), memory saturation is projected in approximately 7–8 months without adding nodes or reducing TTLs.

---

## Operational Telemetry

Datadog receives all application metrics (OpenTelemetry push, 15-second scrape interval), structured logs (via Datadog Agent DaemonSet on EKS), and distributed traces (Datadog APM, 5% sampling on all traffic, 100% sampling on errors and p99 tail). Log retention in Datadog: 15 days live, 30 days rehydratable from S3 archive. Datadog is not HIPAA-eligible; no healthcare customers are onboarded. If healthcare customers are pursued, log routing must be modified before data flows.`,
  },
  {
    id: "security-policy",
    title: "Security Policy",
    kind: "policy",
    source: "security/policy.md",
    content: `# Helios Labs — Security Policy & Posture Summary
**Classification: Confidential — Data Room Only**
**Version: 1.8.0 | Last updated: 2026-05-20**
**Owner: Fatima Al-Rashid (Head of Security) + Arjun Krishnaswamy (CTO)**

---

## Identity & Access Management

**AWS**: IAM is managed via Terraform. Human access uses AWS SSO (IAM Identity Center) federated to Okta. All console access requires MFA enforced at the Okta IdP level. Service accounts use IRSA (IAM Roles for Service Accounts) with pod-level binding in EKS. No long-lived AWS access keys are issued for human accounts; access key issuance is blocked at the SCP level in the AWS Organizations management account.

**GCP**: IAM is managed via Terraform for service accounts. Human access to GCP console uses Workload Identity Federation for CI/CD pipelines. However, MFA enforcement on GCP console login for human users is currently configured as recommended but not enforced via organization policy — individual engineer Google accounts do not have MFA enforcement audited centrally. This is tracked in Vanta as control \`IAM-009 (open)\` and is targeted for remediation by 2026-07-01.

**GitHub**: GitHub Enterprise Cloud, SAML SSO enforced via Okta. Branch protection on \`main\`: require 2 approving reviews, require status checks (CI, Snyk scan, Terraform plan), no force-push, no admin bypass. Outside collaborators: 0.

---

## Secrets Management

Production secrets (database passwords, Stripe keys, Temporal Cloud credentials, third-party API keys) are stored in AWS Secrets Manager. Rotation is configured for RDS credentials (30-day auto-rotation via Lambda). Stripe webhook secrets and Temporal API keys are manually rotated; last rotation was 2026-01-14 for Stripe and 2025-09-30 for Temporal. Developer local secrets use 1Password (Teams). There is no automated secret sprawl scanner; Snyk is used for code-level secret detection in CI (last scan: 2026-05-19, 0 secrets detected in committed code).

The \`HeliosModelArtifactReader\` IAM role is a shared role used by all model-server pods. Its policy grants \`s3:GetObject\` and \`s3:ListBucket\` on \`s3://helios-models-prod/*\` without prefix scoping. A compromise of any model-server pod would allow enumeration and download of all tenant LoRA adapters. The risk is partially mitigated by VPC-restricted S3 access (VPC endpoint policy allows only from the EKS node security groups) but the blast radius remains the full adapter bucket.

---

## Network Security

All production workloads run in a private VPC (10.0.0.0/16, us-east-1). No EC2 instances have public IPs. Ingress to helios-gateway is via an AWS Network Load Balancer with TLS termination at the gateway layer. Security groups follow least-privilege: model-server pods accept inbound gRPC only from router security group. SSH to EKS nodes is disabled; all operator access goes through Teleport (v15.3.2) with session recording enabled and stored in S3 for 1 year.

Network egress is NAT-gated; outbound internet access is limited to a whitelist of endpoints (PyPI, ECR, GitHub, Temporal Cloud, Datadog, Stripe) enforced via an AWS Network Firewall rule group. GCP burst traffic traverses a GCP-to-AWS VPN (HA VPN, 10 Gbps aggregate). The VPN pre-shared key was last rotated 2025-06-01; annual rotation policy exists but has been enforced manually.

---

## SOC2 Status

SOC2 Type I examination is in progress via Vanta + Drata integration with Prescient Assurance (auditor). Target completion: 2026-09-30. Type II audit to commence immediately following Type I issuance, targeting a 6-month observation window (Oct 2026 – Apr 2027). Current Vanta control completion: 74% (131 of 177 controls passing).

Open Vanta controls with HIGH severity: \`IAM-009\` (GCP MFA enforcement), \`DC-014\` (Kafka retention gap), \`VUL-003\` (critical CVE in vLLM dependency: \`transformers 4.42.4\` has CVE-2024-34133 pending upgrade), \`ACC-007\` (annual access reviews not yet conducted for 8 service accounts provisioned in 2023).

Penetration test last conducted: 2025-11-18 by Cobalt.io (crowdsourced). Findings: 2 High, 7 Medium, 14 Low. Both High findings remediated by 2025-12-15 (SSRF via prompt injection in the system-prompt sanitizer, and an IDOR in the adapter management API). Full report available as a separate data room document under NDA.

---

## Incident Log (Selected — Last 18 Months)

**INC-2024-031 | 2024-10-22**
Summary: A misconfigured Karpenter node template caused newly provisioned g5 GPU nodes to launch with an overbroad security group allowing inbound SSH from 0.0.0.0/0. No evidence of unauthorized access; nodes were quarantined and replaced within 40 minutes of detection. Teleport audit logs confirmed no SSH sessions opened during the window.
Remediation: Terraform module for node templates updated to enforce security group validation; Snyk IaC scan added to Terraform PR pipeline.
Status: Closed.

**INC-2025-004 | 2025-02-03**
Summary: A Temporal workflow bug in \`PromptRetentionReaper\` caused it to skip deletion jobs for 12 tenant IDs over a 9-day window. Approximately 2.1 TB of prompt data was retained beyond contracted TTL. Two affected enterprise customers were notified per DPA obligations. No evidence of unauthorized access to retained data.
Remediation: Workflow patched (commit \`a3f1c29\`), backfill deletion job run manually, Temporal workflow audit logging added. Vanta control DC-014 opened to track the residual Kafka gap.
Status: Partially closed (Kafka gap open).

**INC-2025-019 | 2025-08-14**
Summary: Datadog APM trace sampling misconfiguration caused 100% of traces to be forwarded for approximately 6 hours (sampling rate accidentally set to \`1.0\` rather than \`0.05\` following a config rollout). Datadog ingestion bill for the day exceeded monthly budget by 340%. No security impact.
Remediation: Sampling rate restored; Terraform variable type constraint added to prevent float/int ambiguity; Datadog spend alert threshold lowered to 150% of daily average.
Status: Closed.`,
  },
  {
    id: "scalability-memo",
    title: "Scalability Memo",
    kind: "memo",
    source: "architecture/scaling.md",
    content: `# Helios Labs — Scalability Assessment Memo
**Classification: Internal / Data Room — Series B TDD**
**Date: 2026-04-30**
**Author: Priya Nair (Infrastructure Lead) + Daniel Osei (Model Serving)**

---

## Executive Summary

This memo documents Helios's current scale, load test results conducted in April 2026, identified capacity cliffs, and mitigation status. The system comfortably serves current peak load (approximately 1,100 requests per second across all tenants). A 10x load test to 11,000 RPS surfaced two hard cliffs: Postgres connection pool saturation and Redis cluster rebalancing latency under resharding.

---

## Current Baseline (Week of 2026-04-21)

| Metric | Value |
|---|---|
| Peak QPS (observed) | 1,087 RPS |
| Average QPS (24h) | 412 RPS |
| Concurrent sessions (peak) | 4,218 |
| Active GPU shards | 38 |
| Active EKS nodes (total) | 142 |
| Active EKS GPU nodes (g5.48xlarge) | 19 |
| Active EKS CPU nodes (m7i.8xlarge) | 123 |
| Redis memory utilization | 68% |
| Postgres connections (peak) | 214 / 500 pool max |

**Latency baselines (inference, p50/p95/p99, last 30 days):**

| Model class | p50 | p95 | p99 |
|---|---|---|---|
| Mistral-7B | 142ms | 310ms | 498ms |
| Llama-3.1-8B | 158ms | 341ms | 521ms |
| Llama-3.1-70B | 380ms | 612ms | 748ms |
| Qwen2.5-72B | 402ms | 641ms | 789ms |

99.95% SLO target is p99 < 800ms. Qwen2.5-72B at 789ms p99 is within SLO but with only 11ms headroom at current load. Any 15% traffic increase on 72B-class models would breach the SLO without additional GPU provisioning.

---

## Load Test Methodology (2026-04-17 — 2026-04-18)

Load test environment: helios-staging (same instance types, 50% node count, no production traffic). Traffic generation: k6 v0.50.0 scripts replaying a 72-hour anonymized production trace (2026-04-07 through 2026-04-09), scaled to target QPS via k6 cloud executor. LoRA adapter variety: 14 distinct adapters spread across 3 model classes (approximating production adapter diversity). Test duration: 90 minutes per load level (10x, then back to 1x to test recovery).

---

## 10x Load Test Results (11,000 RPS target)

**Achieved peak**: 9,840 RPS sustained; beyond this the system degraded gracefully (HTTP 429s via rate limiting) rather than failing open.

**Latency at 9,840 RPS:**

| Model class | p50 | p95 | p99 | SLO breach? |
|---|---|---|---|---|
| Mistral-7B | 189ms | 487ms | 912ms | **YES** |
| Llama-3.1-8B | 201ms | 511ms | 978ms | **YES** |
| Llama-3.1-70B | 498ms | 791ms | 1,241ms | **YES** |
| Qwen2.5-72B | 541ms | 881ms | 1,487ms | **YES** |

All model classes breached p99 < 800ms SLO under 9x–10x load. Root causes by component:

**Cliff 1 — Postgres connection pool exhaustion (primary bottleneck)**
At approximately 7,200 RPS, billing-api and control-plane pods began queuing on PgBouncer connection slots. PgBouncer (transaction-mode pooling, pool_size=500) ran out of server connections. The RDS instance (db.r7g.16xlarge, 64 vCPU, 512 GB RAM) was at only 38% CPU — the bottleneck is the connection limit, not compute. Mitigation: increasing PgBouncer \`pool_size\` to 1,000 and adding a read replica for billing-event queries. Projected to extend the cliff to approximately 14,000–16,000 RPS. Not yet deployed to production.

**Cliff 2 — Redis cluster rebalancing latency**
At approximately 8,500 RPS, two Redis shards hit 85% memory utilization simultaneously and ElastiCache triggered automatic slot rebalancing. During rebalancing (observed duration: 47 seconds), \`CLUSTERDOWN\` errors caused helios-router to fall back to direct model-server routing without shard-health data, increasing p99 latency by approximately 280ms. Mitigation: pre-scale Redis by adding 2 shards before hitting 75% memory threshold; add a Datadog monitor \`helios.redis.cluster_rebalancing\` with alert threshold at 70% memory per shard. Monitor created (ID: \`dash-redis-mem-7f3a\`), pre-scaling not yet automated.

**Cliff 3 — GPU autoscaling lag**
At 10x load, Karpenter began provisioning additional g5.48xlarge nodes at t+0. First new GPU shard became request-ready at t+6m14s. During this 6-minute window, existing shards ran at 100% GPU utilization and queue depth reached 140 requests per shard (normal operating max: 12). Requests did not fail but latency spiked. Mitigation path: pre-warming a 2-node GPU "warm pool" that stays provisioned but idle during off-peak hours (estimated $3,100/month overhead). Decision deferred pending capacity pricing negotiation with AWS.

---

## Known Single Points of Failure

**Postgres Primary**: Single RDS primary with Multi-AZ standby (automatic failover, RTO approximately 60–90 seconds). During failover, all writes to billing_events and audit_log are blocked. The control plane caches last-known shard state (120s) and can continue routing; new model deployments are blocked. A Postgres primary failure is the most likely cause of an SLO breach under normal operational conditions.

**Temporal Cloud**: helios-worker depends on Temporal Cloud availability. Two brief Temporal Cloud incidents in 2025 (2025-06-12, 2025-09-03) each caused delayed retention jobs and delayed billing event processing (no real-time inference impact). The control plane's direct-write path bypasses Temporal for latency-sensitive operations; only async workflows depend on Temporal.

**helios-shard-manager single binary**: Only 2 replicas; complex stateful LoRA swap logic. A crash-loop here prevents new LoRA adapter loads but does not interrupt in-flight inference on already-loaded adapters.

---

## Growth Headroom Summary

At current 8% MoM growth rate, Helios reaches 2x current load by approximately November 2026 and 4x by mid-2027. The Postgres connection cliff (at 14,000–16,000 RPS post-mitigation) is not a near-term risk at 2x. Redis memory saturation is projected to require node addition by November–December 2026. GPU capacity is elastic (Karpenter + GCP burst) but has 6-minute warm-up latency that is unsuitable for sudden traffic spikes; the warm pool decision should be made before 2x load is sustained.`,
  },
  {
    id: "operations-runbook",
    title: "Operations Runbook",
    kind: "doc",
    source: "ops/runbook.md",
    content: `# Helios Labs — Production Operations Runbook
**Classification: Internal — Engineering**
**Version: 3.2.1 | Last updated: 2026-05-18**
**Owner: On-Call Rotation (primary: Rohan Mehta; secondary: Priya Nair)**

---

## On-Call Structure

**Rotation**: 6 engineers in primary on-call rotation, weekly handoff Mondays 09:00 PT. Secondary (escalation) rotation: CTO + Head of Infrastructure, always available. On-call schedule managed in PagerDuty (team: \`helios-eng-oncall\`). On-call engineer receives a Datadog dashboard link and a Teleport session token at handoff via automated Temporal workflow.

**Escalation path**:
- L1: On-call engineer (PagerDuty alert, 5-minute acknowledgment SLA)
- L2: Escalate to secondary if not acknowledged in 10 minutes or if incident severity >= S2
- L3: CTO + Head of Security for S1 (customer data breach, full inference unavailability > 15 minutes)
- External: AWS Support (Enterprise Support, TAM: Diane Walsh, direct line in 1Password vault)

**Severity definitions**:
- S1: >5% of customer inference requests failing OR p99 inference latency > 1,500ms sustained 5+ minutes
- S2: p99 latency > 1,000ms OR single customer complete inference failure OR any security event
- S3: Non-critical degradation, single-metric anomaly, billing pipeline delay
- S4: Cosmetic / dashboard issues, non-customer-impacting

---

## Alerting Topology

All alerts originate in Datadog and route to PagerDuty. Alert-to-PagerDuty mapping:

| Monitor ID | Name | Threshold | Severity | PD Policy |
|---|---|---|---|---|
| \`mon-7f3a2b\` | inference_p99_latency | > 800ms (5m avg) | S2 | helios-eng-oncall |
| \`mon-8c1d4e\` | inference_error_rate | > 0.5% (1m window) | S1 | helios-eng-oncall + cto |
| \`mon-2e9f1a\` | gpu_utilization_sustained | > 90% (10m avg) | S2 | helios-eng-oncall |
| \`mon-5b7c3d\` | redis_memory_pct | > 80% per shard | S2 | helios-eng-oncall |
| \`mon-9d2e8f\` | postgres_connection_pool | > 450 active connections | S2 | helios-eng-oncall |
| \`mon-1a4b6c\` | temporal_workflow_lag | > 300s | S3 | helios-eng-oncall |
| \`mon-3f8d2a\` | shard_manager_crash_loop | CrashLoopBackOff detected | S1 | helios-eng-oncall + cto |
| \`mon-6e1b9c\` | karpenter_node_provision_failure | > 1 failure in 15m | S2 | helios-eng-oncall |
| \`mon-4c7a1e\` | billing_event_backlog | Kafka consumer lag > 50,000 msgs | S3 | helios-eng-oncall |
| \`dash-redis-mem-7f3a\` | redis_cluster_rebalancing | Rebalancing event detected | S2 | helios-eng-oncall |

Synthetic monitors (\`syn-helios-prod-01\` through \`syn-helios-prod-04\`) test the full inference path (gateway -> model-server -> response) from 4 Datadog locations (AWS us-east-1, eu-west-1, ap-southeast-1, us-west-2) every 60 seconds with a 5-token "health: ok" prompt. Synthetic failure triggers \`mon-8c1d4e\` policy if 2 of 4 locations fail simultaneously.

---

## Deploy Cadence

**Production deploys**: 2–4 per week on average. No deploy freeze except Fridays after 15:00 PT and the 48-hour window before/after customer QBRs (tracked in PagerDuty maintenance windows). All deploys are ArgoCD GitOps: a merge to \`main\` triggers a GitHub Actions workflow that builds and pushes ECR images, updates the Helm values file in the \`infra/k8s/\` directory, and syncs ArgoCD. ArgoCD auto-sync is enabled for non-model-server services. Model-server deploys require manual ArgoCD sync initiation due to the GPU drain process.

**Deploy pipeline steps (model-server)**:
1. PR merged to \`main\`; GitHub Actions builds \`helios-model-server:sha-<7>\` and pushes to ECR
2. Helm values updated in \`infra/k8s/apps/model-server/values-prod.yaml\` (image tag)
3. On-call engineer initiates ArgoCD sync for \`helios-model-server\` app
4. ArgoCD applies a RollingUpdate with \`maxUnavailable: 0\`, \`maxSurge: 1\`; each new pod waits for readiness probe (first successful inference request) before old pod is drained
5. shard-manager signals adapter reload on new pods; old pods drain in-flight requests (graceful shutdown timeout: 30 seconds)
6. Deploy complete when all old pods terminated; smoke test via synthetic monitor \`syn-helios-prod-01\`

**Model-server deploy time (observed p50)**: 12 minutes end-to-end. p99: 27 minutes (occurs when a LoRA adapter swap on a new pod exceeds the 2-second SLA and shard-manager retries).

---

## Rollback Procedure

**Automatic rollback (Argo Rollout — non-model-server services)**: If error rate exceeds 2% within 5 minutes of a new deployment, ArgoCD Rollouts automatically promotes the previous ReplicaSet. Observed in production: 3 times since launch, most recently 2026-03-08 (a gateway Bun runtime regression).

**Manual rollback (model-server)**:
1. Identify the last known-good image tag: \`kubectl -n helios get deploy helios-model-server -o jsonpath='{.spec.template.spec.containers[0].image}'\`; check git log for prior tag
2. Update \`values-prod.yaml\` image tag to the prior tag and commit to a \`hotfix/rollback-<date>\` branch with a 1-reviewer PR (async review acceptable in S1)
3. ArgoCD sync (manual) to the prior tag; same rolling update procedure as deploy
4. Notify affected customers via status.helios.ai (Statuspage) within 10 minutes of initiating rollback if a customer-visible SLO breach occurred

**Database migration rollback**: Alembic down-migrations exist for all migrations since \`rev 20240901_init\`. Rollback is manual; on-call engineer runs \`alembic downgrade -1\` via a Temporal one-off activity to avoid direct DB access. Destructive migrations (column drops) are guarded by a \`--require-approval\` flag that blocks automatic CI merge without a migration-safety review from Rohan Mehta or a designated reviewer.

---

## Post-Incident Review (PIR) Process

S1 and S2 incidents require a PIR document within 5 business days. PIR template is in \`docs/pir-template.md\`. Required sections: timeline (minute-by-minute), root cause (5-whys), contributing factors, customer impact (tenants affected, duration, SLO credit eligibility), action items (owner, due date, Vanta control link if applicable).

PIRs are reviewed in the weekly Engineering All-Hands (Thursdays 10:00 PT). Action items tracked in Linear (project: \`Security & Reliability\`). SLO credit decisions are made by the CTO within 2 business days of PIR completion.

**MTTD / MTTR (Q1 2026, S1+S2 incidents):**

| Quarter | Incidents | MTTD (median) | MTTR (median) | MTTR (p90) |
|---|---|---|---|---|
| Q1 2026 | 7 | 3m 12s | 18m 44s | 41m 02s |
| Q4 2025 | 9 | 4m 58s | 24m 11s | 58m 30s |

MTTD improvement is attributed to the synthetic monitor cadence reduction from 5 minutes to 60 seconds (implemented 2026-01-14). MTTR improvement is attributed to the Teleport session pre-provisioning at on-call handoff reducing access friction.`,
  },
  {
    id: "cost-and-commercials",
    title: "Cost & Commercials",
    kind: "spreadsheet",
    source: "finance/unit-economics.md",
    content: `# Helios Labs — Unit Economics & Commercial Summary
**Classification: Board Confidential — Data Room**
**Date: 2026-05-15**
**Author: Neha Patel (CFO) + Arjun Krishnaswamy (CTO)**

---

## Revenue Summary

- ARR (as of 2026-05-01): **$42.0M**
- MoM ARR growth (trailing 3-month average): **8.0%**
- Implied forward ARR (12 months at current rate): ~$91.4M (rule of 78 at flat MoM)
- Total enterprise customers: **38**
- ACV range: $120K (smallest Growth customer) to $4.2M (largest Enterprise customer)
- Contract mix: 71% annual, 24% multi-year (2–3 year), 5% monthly
- Average contract length: 16.4 months

---

## Gross Margin

**Trailing 12-month blended gross margin: 61.4%**

Gross margin has expanded from 48.2% at Series A close (2024-09) to 61.4% (2026-04) driven primarily by:
1. Negotiated volume discounts on AWS Reserved Instances (3-year commit signed 2025-06 for 80% of baseline GPU capacity)
2. vLLM continuous batching improvements reducing per-token GPU-seconds by approximately 22% since v0.4.0
3. GCP burst used only for overflow, keeping baseline cost on reserved capacity

Gross margin target for 2026 exit: 67–70%, contingent on Qwen2.5-72B serving efficiency improvements (currently the lowest-margin model class at 52.1% GM).

---

## Unit Economics by Model Class

| Model class | Representative model | Avg output tokens per request | Infrastructure cost ($/Mtok) | Blended price to customer ($/Mtok) | Gross margin |
|---|---|---|---|---|---|
| 7B class | Mistral-7B-Instruct-v0.3 | 412 | $0.21 | $0.60 | 65.0% |
| 8B class | Llama-3.1-8B-Instruct | 398 | $0.22 | $0.65 | 66.2% |
| 70B class | Llama-3.1-70B-Instruct | 487 | $0.38 | $1.10 | 65.5% |
| 72B class | Qwen2.5-72B-Instruct | 501 | $0.51 | $1.05 | 51.4% |
| **Blended (traffic-weighted p50)** | | | **$0.34** | **$0.88** | **61.4%** |

Qwen2.5-72B margin compression is due to its larger KV cache memory footprint reducing shard concurrency by approximately 30% versus Llama-3.1-70B, despite similar parameter counts. The team is evaluating a price increase on 72B-class from $1.05 to $1.20/Mtok for new contracts (current contracts are locked at $1.05 for the contract term). If the 72B price increase is applied universally on renewal, blended gross margin improves by approximately 2.1 percentage points.

---

## Customer ARR Concentration (Top 10)

| Rank | Customer pseudonym | ARR | % of total ARR | Contract type | Renewal date |
|---|---|---|---|---|---|
| 1 | Lighthouse Systems | $4.20M | 10.0% | 3-year, ramp | 2027-03-01 |
| 2 | Castleton Financial | $3.80M | 9.0% | 2-year, fixed | 2026-09-15 |
| 3 | Meridian Health | $3.10M | 7.4% | Annual, auto-renew | 2026-11-01 |
| 4 | Apex Retail Group | $2.75M | 6.5% | Annual, ramp | 2027-01-15 |
| 5 | Orbital Data | $2.40M | 5.7% | 2-year, fixed | 2027-05-01 |
| 6 | Vantage Legal | $1.95M | 4.6% | Annual | 2026-10-30 |
| 7 | Pinnacle Logistics | $1.70M | 4.0% | Annual | 2026-12-01 |
| 8 | Solace Insurance | $1.50M | 3.6% | Annual | 2027-02-28 |
| 9 | Hearthstone Media | $1.20M | 2.9% | Monthly | Rolling |
| 10 | Talion Manufacturing | $1.10M | 2.6% | Annual | 2026-08-15 |
| **Top 10 total** | | **$23.70M** | **56.4%** | | |

**Concentration risk note**: The top 2 customers (Lighthouse Systems, Castleton Financial) represent 19% of ARR. Castleton Financial's contract renews in September 2026; there is an open commercial discussion around a price renegotiation (they are requesting a 12% discount on 70B-class inference in exchange for a 3-year extension). If Castleton does not renew, ARR impact is $3.80M (9% decline). This scenario is modeled in the bear-case financial projections (Tab 7B of the CFO model).

**Meridian Health** (rank 3, $3.10M ARR) is a healthcare customer. They currently process de-identified patient discharge summaries through Helios for ICD coding assistance. Helios does not have a BAA in place and does not process PHI under contract. Meridian's legal team raised a BAA request in March 2026; Helios's outside counsel (Orrick) is reviewing HIPAA applicability. If Helios is determined to be a Business Associate, a BAA must be executed before the November 2026 auto-renewal or the contract is at risk. This is flagged in the Q2 2026 legal risk register.

---

## Contract Structure & Commercial Terms

**Standard annual contract**:
- Payment: annual upfront, invoiced 30 days before term start
- Usage overage: metered at 1.2x contracted per-token rate, invoiced monthly
- SLA credits: 10% of monthly fees for any month where p99 inference latency > 800ms on more than 0.05% of requests; 25% credit for > 0.5% of requests
- Data processing: standard DPA included; EU SCCs attached for EU-resident data
- Termination for convenience: 90-day notice, no refund of prepaid annual fees

**Ramp clauses**: 6 of 38 contracts have annual ramp commitments (customer commits to increasing minimum spend in years 2 and 3). Aggregate ramp-year 2 committed ARR: $7.4M incremental (above current ARR from those 6 customers). Ramp is contingent on customer not exercising the "performance exit" clause (available if p99 SLO is breached more than 3 times in any calendar quarter).

**Monthly customers**: 2 customers on monthly rolling contracts (including Hearthstone Media). These represent $1.85M ARR with no lock-in; churn risk is higher. One monthly customer (not Hearthstone) has not renewed in 60 days and is in payment follow-up (balance: $48,200 overdue).

---

## Infrastructure Cost Breakdown (April 2026 Actuals)

| Category | Monthly cost | % of infra total |
|---|---|---|
| AWS GPU compute (g5.48xlarge, reserved + on-demand) | $184,200 | 42.8% |
| AWS CPU compute (EKS nodes, m7i family) | $67,400 | 15.7% |
| AWS RDS (db.r7g.16xlarge, Multi-AZ) | $18,900 | 4.4% |
| AWS ElastiCache (r7g.2xlarge x 18 nodes) | $29,400 | 6.8% |
| AWS MSK (Kafka, 3 brokers) | $8,100 | 1.9% |
| AWS S3 + data transfer | $12,300 | 2.9% |
| AWS NLB, NAT, VPC infra | $6,200 | 1.4% |
| GCP GPU burst (variable) | $67,800 | 15.8% |
| SaaS tooling (Datadog, Temporal, PagerDuty, etc.) | $36,200 | 8.4% |
| **Total** | **$430,500** | 100% |

GCP burst costs are highly variable (range: $12,000 in low-burst months to $81,000 in high-burst months Q1 2026). Variance is driven by AWS GPU spot market tightness and customer launch events. The team is evaluating a second AWS region (us-west-2) with Reserved GPU capacity as an alternative to GCP burst, which would convert variable burst cost to fixed reserved cost and eliminate the cross-cloud routing complexity.`,
  },
];
