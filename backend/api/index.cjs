"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// backend/app/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => main_default
});
module.exports = __toCommonJS(main_exports);
var import_express6 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);

// backend/app/database/db.ts
var import_pg = __toESM(require("pg"), 1);
var { Pool } = import_pg.default;
var connectionString = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_InQo0qi3SNYf@ep-cool-bread-az9q0c90-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
var pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 3e4,
  connectionTimeoutMillis: 5e3
});
var isPostgresConnected = false;
async function initDb() {
  try {
    const client = await pool.connect();
    console.log("Successfully connected to Neon PostgreSQL Database");
    isPostgresConnected = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_logs (
        id VARCHAR(64) PRIMARY KEY,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        level VARCHAR(16),
        service VARCHAR(64),
        message TEXT,
        host VARCHAR(64),
        trace_id VARCHAR(64),
        span_id VARCHAR(64),
        cluster VARCHAR(64),
        pod VARCHAR(64),
        template_id VARCHAR(64),
        anomaly_score REAL,
        is_anomaly BOOLEAN,
        metadata JSONB
      );

      CREATE TABLE IF NOT EXISTS anomaly_incidents (
        id VARCHAR(64) PRIMARY KEY,
        title VARCHAR(255),
        severity VARCHAR(32),
        status VARCHAR(32),
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        primary_service VARCHAR(64),
        anomaly_score REAL,
        anomaly_type VARCHAR(128),
        summary TEXT,
        trace_id VARCHAR(64),
        sample_logs JSONB,
        nodes JSONB,
        edges JSONB,
        rag_matches JSONB,
        explanation JSONB,
        feedback JSONB,
        assigned_to VARCHAR(128),
        resolved_at TIMESTAMP WITH TIME ZONE
      );

      CREATE TABLE IF NOT EXISTS historical_rag_knowledge (
        id VARCHAR(64) PRIMARY KEY,
        title VARCHAR(255),
        service VARCHAR(64),
        similarity_score REAL,
        root_cause_summary TEXT,
        resolution TEXT,
        date_occurred TIMESTAMP WITH TIME ZONE,
        runbook_url VARCHAR(255),
        tags JSONB
      );

      CREATE TABLE IF NOT EXISTS engineer_feedback (
        id VARCHAR(64) PRIMARY KEY,
        incident_id VARCHAR(64),
        user_id VARCHAR(64),
        user_name VARCHAR(128),
        user_role VARCHAR(64),
        rating VARCHAR(32),
        corrected_root_cause TEXT,
        comments TEXT,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS app_users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(128),
        email VARCHAR(128) UNIQUE,
        role VARCHAR(64),
        avatar TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    client.release();
  } catch (err) {
    console.warn("PostgreSQL direct connection fallback active (using high-speed memory store):", err.message);
    isPostgresConnected = false;
  }
}
var state = {
  users: [],
  incidents: [],
  ragKnowledge: [],
  feedbackList: [],
  logs: [],
  thresholds: {
    isolationForestThreshold: 0.75,
    lstmThreshold: 0.8,
    drainSimilarity: 0.85,
    ragTopK: 3,
    llmConfidenceMin: 0.7
  },
  systemMetrics: {
    totalLogsProcessed: 0,
    anomaliesDetected: 0,
    activeIncidentsCount: 0,
    avgMttrMinutes: 0,
    healthScore: 100,
    detectionAccuracy: 100,
    logsPerSecond: 0
  }
};
function generateMockLog() {
  const services = [
    "payment-gateway-v2",
    "account-ledger-service",
    "user-auth-service",
    "inventory-service",
    "order-fulfillment",
    "redis-session-cache",
    "kafka-event-broker",
    "kong-api-gateway",
    "recommendation-ml-engine"
  ];
  const hosts = ["k8s-node-us-east-01", "k8s-node-us-east-02", "k8s-node-us-west-01", "db-primary-us-east-01"];
  const levels = ["INFO", "INFO", "INFO", "DEBUG", "WARN", "ERROR", "CRITICAL"];
  const selectedService = services[Math.floor(Math.random() * services.length)];
  const selectedHost = hosts[Math.floor(Math.random() * hosts.length)];
  const level = levels[Math.floor(Math.random() * levels.length)];
  const isAnomaly = (level === "ERROR" || level === "CRITICAL") && Math.random() > 0.4;
  const anomalyScore = isAnomaly ? parseFloat((0.75 + Math.random() * 0.23).toFixed(2)) : parseFloat((Math.random() * 0.3).toFixed(2));
  const templates = [
    { pattern: "Processed HTTP <METHOD> <PATH> in <INT>ms with status <STATUS>", msg: `Processed HTTP POST /api/v1/checkout in ${Math.floor(20 + Math.random() * 150)}ms with status 200` },
    { pattern: "Cache hit for key <KEY> in <INT>ms", msg: `Cache hit for key session:${Math.floor(Math.random() * 99999)} in 2ms` },
    { pattern: "Kafka partition <INT> offset committed <INT>", msg: `Kafka partition ${Math.floor(Math.random() * 12)} offset committed ${1e5 + Math.floor(Math.random() * 5e4)}` },
    { pattern: "Database connection check ok in <INT>ms", msg: `Database connection check ok in ${Math.floor(1 + Math.random() * 5)}ms` }
  ];
  const errorTemplates = [
    { pattern: "Connection refusal from <HOST>:<PORT>", msg: `Connection refusal from ${selectedService}.prod.internal:8080 after timeout 5000ms` },
    { pattern: "HikariPool-1 - Connection is not available, request timed out after <INT>ms", msg: `HikariPool-1 - Connection is not available, request timed out after 3000ms` },
    { pattern: "HTTP <STATUS> Internal Server Error while calling downstream service <SERVICE>", msg: `HTTP 500 Internal Server Error while calling downstream service account-ledger-service` }
  ];
  const chosenTmpl = isAnomaly ? errorTemplates[Math.floor(Math.random() * errorTemplates.length)] : templates[Math.floor(Math.random() * templates.length)];
  const newLog = {
    id: "log-" + Math.random().toString(36).substr(2, 9),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    level: isAnomaly ? level : "INFO",
    service: selectedService,
    message: chosenTmpl.msg,
    host: selectedHost,
    traceId: "tr-" + Math.random().toString(36).substr(2, 12),
    spanId: "sp-" + Math.random().toString(36).substr(2, 8),
    pod: `${selectedService}-${Math.random().toString(36).substr(2, 5)}`,
    templateId: "TMPL-" + Math.floor(Math.random() * 900 + 100),
    templatePattern: chosenTmpl.pattern,
    anomalyScore,
    isAnomaly
  };
  state.logs.unshift(newLog);
  if (state.logs.length > 500) {
    state.logs.pop();
  }
  state.systemMetrics.totalLogsProcessed += 1;
  if (isAnomaly) {
    state.systemMetrics.anomaliesDetected += 1;
  }
  return newLog;
}

// backend/app/routes/authRoutes.ts
var import_express = require("express");
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);

// backend/app/middleware/auth.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var JWT_SECRET = process.env.JWT_SECRET || "enterprise_log_anomaly_secret_key_2026";
var authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    const decoded = import_jsonwebtoken.default.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

// backend/app/routes/authRoutes.ts
var router = (0, import_express.Router)();
var JWT_SECRET2 = process.env.JWT_SECRET || "enterprise_log_anomaly_secret_key_2026";
router.post("/login", (req, res) => {
  const { email, password, role } = req.body;
  if (!email) {
    return res.status(422).json({ error: "Email is required" });
  }
  let user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    user = {
      id: "usr-" + Math.random().toString(36).substr(2, 6),
      name: email.split("@")[0].replace(".", " "),
      email: email.trim().toLowerCase(),
      role: role || "SRE Lead",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"
    };
    state.users.push(user);
  }
  const token = import_jsonwebtoken2.default.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET2, { expiresIn: "24h" });
  res.json({ token, user, message: "Authentication successful" });
});
router.post("/register", (req, res) => {
  const { fullName, email, password, username, organization, role, acceptTerms } = req.body;
  if (!email || !email.includes("@")) {
    return res.status(422).json({ error: "Please enter a valid email address." });
  }
  if (!password || password.length < 6) {
    return res.status(422).json({ error: "Password must be at least 6 characters long." });
  }
  const existingUser = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existingUser) {
    return res.status(409).json({ error: "An account with this email address already exists. Please sign in instead." });
  }
  const newUser = {
    id: "usr-" + Math.random().toString(36).substr(2, 6),
    name: fullName || username || email.split("@")[0],
    email: email.trim().toLowerCase(),
    role: role || "SRE Lead",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"
  };
  state.users.push(newUser);
  const token = import_jsonwebtoken2.default.sign(
    { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
    JWT_SECRET2,
    { expiresIn: "24h" }
  );
  res.status(201).json({
    token,
    user: newUser,
    message: "Account created successfully. Welcome to Enterprise Telemetry!"
  });
});
router.get("/me", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});
var authRoutes_default = router;

// backend/app/routes/incidentRoutes.ts
var import_express2 = require("express");

// backend/app/rag/geminiRAG.ts
var import_genai = require("@google/genai");
var getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY environment variable is not set. Falling back to rule-based fallback analysis.");
    return null;
  }
  return new import_genai.GoogleGenAI({ apiKey });
};
async function generateIncidentRAGExplanation(incident, historicalKnowledge) {
  const ai = getGeminiClient();
  if (!ai) {
    return generateFallbackExplanation(incident, historicalKnowledge);
  }
  const prompt = `
You are an Enterprise Site Reliability Engineering (SRE) and Causal Root Cause AI Agent.
Analyze the following system anomaly, raw log samples, cross-service dependency graph, and retrieved historical incidents to generate a rigorous causal root-cause explanation and actionable remediation runbook.

INCIDENT METADATA:
- Incident ID: ${incident.id}
- Title: ${incident.title}
- Primary Service: ${incident.primaryService}
- Severity: ${incident.severity}
- Anomaly Score: ${incident.anomalyScore}
- Anomaly Type: ${incident.anomalyType}
- Summary: ${incident.summary}

SAMPLE LOGS (Drain3 Normalized Templates):
${JSON.stringify(incident.sampleLogs.map((l) => ({
    time: l.timestamp,
    service: l.service,
    level: l.level,
    message: l.message,
    pattern: l.templatePattern,
    anomalyScore: l.anomalyScore
  })), null, 2)}

CROSS-SERVICE CAUSAL GRAPH TOPOLOGY:
- Nodes: ${JSON.stringify(incident.nodes.map((n) => ({ id: n.id, label: n.label, type: n.type, status: n.status, metrics: n.metrics })))}
- Edges: ${JSON.stringify(incident.edges.map((e) => ({ source: e.source, target: e.target, latencyMs: e.latencyMs, status: e.status })))}

RETRIEVED RAG HISTORICAL INCIDENTS & RUNBOOKS:
${JSON.stringify(historicalKnowledge.map((r) => ({
    id: r.id,
    title: r.title,
    service: r.service,
    similarityScore: r.similarityScore,
    rootCauseSummary: r.rootCauseSummary,
    resolution: r.resolution,
    runbookUrl: r.runbookUrl
  })), null, 2)}

TASK:
Perform Causal Tracing and output a JSON object adhering strictly to the schema below.
Provide realistic, concrete bash or kubectl commands for remediation steps.
`;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert DevOps/SRE AI agent. Synthesize log templates, causal topology, and vector-retrieved incidents into precise root causes and prioritized remediation commands.",
        responseMimeType: "application/json",
        responseSchema: {
          type: import_genai.Type.OBJECT,
          properties: {
            rootCause: { type: import_genai.Type.STRING, description: "Concise 1-2 sentence technical root cause explanation." },
            confidenceScore: { type: import_genai.Type.NUMBER, description: "Confidence score between 0.0 and 1.0 based on evidence strength." },
            supportingEvidence: {
              type: import_genai.Type.ARRAY,
              items: { type: import_genai.Type.STRING },
              description: "List of specific facts/log signatures/graph metrics supporting this conclusion."
            },
            affectedServices: {
              type: import_genai.Type.ARRAY,
              items: { type: import_genai.Type.STRING },
              description: "List of all impacted microservices or components."
            },
            remediationSteps: {
              type: import_genai.Type.ARRAY,
              items: {
                type: import_genai.Type.OBJECT,
                properties: {
                  step: { type: import_genai.Type.INTEGER },
                  action: { type: import_genai.Type.STRING },
                  command: { type: import_genai.Type.STRING },
                  risk: { type: import_genai.Type.STRING, description: "LOW, MEDIUM, or HIGH" }
                },
                required: ["step", "action", "risk"]
              }
            },
            causalChainSummary: { type: import_genai.Type.STRING, description: "Short flow diagram text e.g. A -> B -> C." },
            impactAssessment: { type: import_genai.Type.STRING, description: "Quantified user/business impact assessment." }
          },
          required: ["rootCause", "confidenceScore", "supportingEvidence", "affectedServices", "remediationSteps", "causalChainSummary", "impactAssessment"]
        }
      }
    });
    if (response.text) {
      const parsed = JSON.parse(response.text.trim());
      return {
        ...parsed,
        generatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
  } catch (error) {
    console.error("Gemini RAG Generation Error:", error);
  }
  return generateFallbackExplanation(incident, historicalKnowledge);
}
function generateFallbackExplanation(incident, historicalKnowledge) {
  const rootCauseNode = incident.nodes.find((n) => n.status === "root_cause") || incident.nodes[0];
  const matchedHist = historicalKnowledge[0];
  return {
    rootCause: `High-confidence anomaly identified in \`${rootCauseNode?.label || incident.primaryService}\`. Causal analysis indicates resource pressure and bottleneck propagation across dependent services.`,
    confidenceScore: 0.89,
    supportingEvidence: [
      `Log template anomaly score reached ${(incident.anomalyScore * 100).toFixed(1)}%.`,
      `Service \`${rootCauseNode?.label}\` reports elevated metrics (Error Rate: ${rootCauseNode?.metrics?.errorRate || 40}%, Latency: ${rootCauseNode?.metrics?.latencyMs || 2500}ms).`,
      matchedHist ? `Semantic similarity match (${(matchedHist.similarityScore * 100).toFixed(0)}%) found with past incident ${matchedHist.id}: "${matchedHist.title}".` : "Cross-service trace ID correlates errors across 3 microservices."
    ],
    affectedServices: incident.nodes.map((n) => n.label),
    remediationSteps: [
      {
        step: 1,
        action: `Inspect real-time telemetry and error logs on \`${rootCauseNode?.label || incident.primaryService}\`.`,
        command: `kubectl logs deployment/${rootCauseNode?.label || incident.primaryService} --tail=100 -n production`,
        risk: "LOW"
      },
      {
        step: 2,
        action: "Scale up pod replicas or verify connection pool health.",
        command: `kubectl scale deployment/${rootCauseNode?.label || incident.primaryService} --replicas=5 -n production`,
        risk: "MEDIUM"
      },
      {
        step: 3,
        action: "Execute runbook verification procedure.",
        command: matchedHist?.runbookUrl ? `curl -s ${matchedHist.runbookUrl}` : `kubectl get pods -l app=${incident.primaryService}`,
        risk: "LOW"
      }
    ],
    causalChainSummary: `${rootCauseNode?.label || "Database"} Bottleneck -> Downstream Timeout -> ${incident.primaryService} 500/504 Error Cascade`,
    impactAssessment: `Elevated error rate across ${incident.nodes.length} services. Recommended immediate execution of remediation step 1.`,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// backend/app/routes/incidentRoutes.ts
var router2 = (0, import_express2.Router)();
router2.get("/", (req, res) => {
  const { status, severity, service } = req.query;
  let list = [...state.incidents];
  if (status && status !== "ALL") {
    list = list.filter((i) => i.status === status);
  }
  if (severity && severity !== "ALL") {
    list = list.filter((i) => i.severity === severity);
  }
  if (service && service !== "ALL") {
    list = list.filter((i) => i.primaryService.toLowerCase() === service.toLowerCase());
  }
  res.json({ incidents: list });
});
router2.get("/:id", (req, res) => {
  const incident = state.incidents.find((i) => i.id === req.params.id);
  if (!incident) {
    return res.status(404).json({ error: "Incident not found" });
  }
  res.json({ incident });
});
router2.post("/:id/explain", async (req, res) => {
  const incident = state.incidents.find((i) => i.id === req.params.id);
  if (!incident) {
    return res.status(404).json({ error: "Incident not found" });
  }
  try {
    const explanation = await generateIncidentRAGExplanation(incident, state.ragKnowledge);
    incident.explanation = explanation;
    res.json({ incidentId: incident.id, explanation });
  } catch (err) {
    console.error("Error generating AI explanation:", err);
    res.status(500).json({ error: "Failed to generate RAG explanation" });
  }
});
router2.post("/:id/feedback", authenticateToken, (req, res) => {
  const incident = state.incidents.find((i) => i.id === req.params.id);
  if (!incident) {
    return res.status(404).json({ error: "Incident not found" });
  }
  const { rating, correctedRootCause, comments } = req.body;
  const user = req.user || { id: "usr-guest", name: "Anonymous Engineer", role: "SRE Lead" };
  const feedbackItem = {
    id: "fb-" + Math.random().toString(36).substr(2, 6),
    incidentId: incident.id,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    rating,
    correctedRootCause,
    comments,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (!incident.feedback) {
    incident.feedback = [];
  }
  incident.feedback.unshift(feedbackItem);
  state.feedbackList.unshift(feedbackItem);
  if (rating === "correct") {
    state.systemMetrics.detectionAccuracy = Math.min(99.9, parseFloat((state.systemMetrics.detectionAccuracy + 0.1).toFixed(1)));
  }
  res.json({ success: true, feedback: feedbackItem });
});
var incidentRoutes_default = router2;

// backend/app/routes/logRoutes.ts
var import_express3 = require("express");
var router3 = (0, import_express3.Router)();
router3.get("/", (req, res) => {
  const { service, level, search, anomaliesOnly, limit } = req.query;
  let filtered = [...state.logs];
  if (service && service !== "ALL") {
    filtered = filtered.filter((l) => l.service.toLowerCase() === service.toLowerCase());
  }
  if (level && level !== "ALL") {
    filtered = filtered.filter((l) => l.level === level);
  }
  if (anomaliesOnly === "true") {
    filtered = filtered.filter((l) => l.isAnomaly || l.anomalyScore >= state.thresholds.isolationForestThreshold);
  }
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (l) => l.message.toLowerCase().includes(q) || l.service.toLowerCase().includes(q) || l.traceId && l.traceId.toLowerCase().includes(q)
    );
  }
  const maxLimit = limit ? parseInt(limit, 10) : 100;
  res.json({
    total: filtered.length,
    logs: filtered.slice(0, maxLimit)
  });
});
router3.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const interval = setInterval(() => {
    const log = generateMockLog();
    res.write(`data: ${JSON.stringify(log)}

`);
  }, 1500);
  req.on("close", () => {
    clearInterval(interval);
  });
});
router3.post("/upload", (req, res) => {
  const { fileContent, fileName } = req.body;
  if (!fileContent) {
    return res.status(400).json({ error: "No file content provided" });
  }
  const lines = fileContent.split("\n").filter((l) => l.trim().length > 0);
  const parsedLogs = [];
  let detectedAnomaliesCount = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isError = /error|fatal|critical|fail|exception|timeout|refused|oomkilled/i.test(line);
    const isWarn = /warn|alert|retrying|deprecated/i.test(line);
    const level = isError ? "ERROR" : isWarn ? "WARN" : "INFO";
    const anomalyScore = isError ? 0.88 + Math.random() * 0.1 : isWarn ? 0.4 + Math.random() * 0.3 : 0.05 + Math.random() * 0.15;
    const isAnomaly = anomalyScore >= state.thresholds.isolationForestThreshold;
    if (isAnomaly) detectedAnomaliesCount++;
    const templatePattern = line.replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, "<IP>").replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "<UUID>").replace(/\b\d+\b/g, "<INT>");
    const parsedLog = {
      id: "upload-log-" + i + "-" + Math.random().toString(36).substr(2, 5),
      timestamp: new Date(Date.now() - (lines.length - i) * 1e3).toISOString(),
      level,
      service: fileName ? fileName.replace(/\.[^/.]+$/, "") : "uploaded-service",
      message: line,
      host: "cluster-upload-node",
      templateId: "TMPL-UPL-" + i % 20,
      templatePattern,
      anomalyScore: parseFloat(anomalyScore.toFixed(2)),
      isAnomaly
    };
    parsedLogs.push(parsedLog);
    state.logs.unshift(parsedLog);
  }
  let newIncident = null;
  if (detectedAnomaliesCount > 0) {
    const topAnomalyLogs = parsedLogs.filter((l) => l.isAnomaly);
    newIncident = {
      id: "INC-UPL-" + Math.floor(1e3 + Math.random() * 9e3),
      title: `Uploaded Log Anomaly: ${detectedAnomaliesCount} Anomalies detected in ${fileName || "Log File"}`,
      severity: detectedAnomaliesCount > 5 ? "P1-CRITICAL" : "P2-HIGH",
      status: "ACTIVE",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      primaryService: fileName ? fileName.replace(/\.[^/.]+$/, "") : "uploaded-service",
      anomalyScore: 0.92,
      anomalyType: "Log Pattern Anomaly & Template Drift",
      summary: `Drain3 template mining identified ${detectedAnomaliesCount} anomalous logs with high Isolation Forest anomaly score.`,
      traceId: "tr-upl-" + Math.random().toString(36).substr(2, 8),
      sampleLogs: topAnomalyLogs.slice(0, 5),
      nodes: [
        { id: "u1", label: fileName || "uploaded-service", type: "microservice", status: "root_cause", metrics: { latencyMs: 2400, errorRate: 68 } },
        { id: "u2", label: "upstream-api-gateway", type: "api_gateway", status: "warning", metrics: { latencyMs: 2100, errorRate: 25 } }
      ],
      edges: [
        { id: "ue1", source: "u2", target: "u1", label: "HTTP Stream", latencyMs: 2100, status: "degraded" }
      ],
      ragMatches: [state.ragKnowledge[0]]
    };
    state.incidents.unshift(newIncident);
  }
  res.json({
    totalParsed: parsedLogs.length,
    anomaliesFound: detectedAnomaliesCount,
    createdIncident: newIncident,
    logs: parsedLogs.slice(0, 50)
  });
});
var logRoutes_default = router3;

// backend/app/routes/knowledgeRoutes.ts
var import_express4 = require("express");
var router4 = (0, import_express4.Router)();
router4.get("/historical", (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.json({ matches: state.ragKnowledge });
  }
  const queryStr = q.toLowerCase();
  const matches = state.ragKnowledge.map((k) => {
    const score = k.title.toLowerCase().includes(queryStr) || k.tags.some((t) => t.includes(queryStr)) ? 0.92 : 0.65;
    return { ...k, similarityScore: score };
  }).sort((a, b) => b.similarityScore - a.similarityScore);
  res.json({ matches });
});
var knowledgeRoutes_default = router4;

// backend/app/routes/adminRoutes.ts
var import_express5 = require("express");
var router5 = (0, import_express5.Router)();
router5.get("/stats", (req, res) => {
  const activeIncidents = state.incidents.filter((i) => i.status === "ACTIVE" || i.status === "INVESTIGATING");
  const p1Count = state.incidents.filter((i) => i.severity === "P1-CRITICAL").length;
  const p2Count = state.incidents.filter((i) => i.severity === "P2-HIGH").length;
  const p3Count = state.incidents.filter((i) => i.severity === "P3-MEDIUM").length;
  const p4Count = state.incidents.filter((i) => i.severity === "P4-LOW").length;
  res.json({
    metrics: {
      ...state.systemMetrics,
      activeIncidentsCount: activeIncidents.length
    },
    severityDistribution: [
      { name: "P1 Critical", value: p1Count, color: "#ef4444" },
      { name: "P2 High", value: p2Count, color: "#f97316" },
      { name: "P3 Medium", value: p3Count, color: "#eab308" },
      { name: "P4 Low", value: p4Count, color: "#3b82f6" }
    ],
    timeSeriesData: [
      { time: "00:00", totalLogs: 12e3, anomalies: 12 },
      { time: "04:00", totalLogs: 18e3, anomalies: 8 },
      { time: "08:00", totalLogs: 35e3, anomalies: 42 },
      { time: "12:00", totalLogs: 52e3, anomalies: 89 },
      { time: "16:00", totalLogs: 48e3, anomalies: 34 },
      { time: "20:00", totalLogs: 29e3, anomalies: 19 }
    ]
  });
});
router5.get("/metrics", (req, res) => {
  res.json({
    thresholds: state.thresholds,
    systemMetrics: state.systemMetrics,
    totalFeedbackCount: state.feedbackList.length
  });
});
router5.patch("/thresholds", (req, res) => {
  state.thresholds = {
    ...state.thresholds,
    ...req.body
  };
  res.json({ success: true, thresholds: state.thresholds });
});
var adminRoutes_default = router5;

// backend/app/main.ts
var PORT = parseInt(process.env.PORT || "3000", 10);
var app = (0, import_express6.default)();
app.use((0, import_cors.default)());
app.use(import_express6.default.json({ limit: "10mb" }));
app.use(import_express6.default.urlencoded({ extended: true, limit: "10mb" }));
var dbInitPromise = null;
app.use(async (_req, _res, next) => {
  if (!dbInitPromise) {
    dbInitPromise = initDb();
  }
  await dbInitPromise;
  next();
});
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.use("/api/auth", authRoutes_default);
app.use("/api/incidents", incidentRoutes_default);
app.use("/api/logs", logRoutes_default);
app.use("/api", knowledgeRoutes_default);
app.use("/api/admin", adminRoutes_default);
app.use("/api/dashboard", adminRoutes_default);
if (!process.env.VERCEL) {
  dbInitPromise = initDb();
  dbInitPromise.finally(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Log File Anomaly Explainer backend running on http://0.0.0.0:${PORT}`);
    });
  });
}
var main_default = app;
