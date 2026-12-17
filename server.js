const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getCloudPricing } = require('./cloud-pricing-service');

function loadLocalEnvironment() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((line) => {
    const entry = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!entry || entry[1] in process.env) return;
    const value = entry[2].replace(/^(['"])(.*)\1$/, '$2');
    process.env[entry[1]] = value;
  });
}

loadLocalEnvironment();

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_PATH = path.join(ROOT, 'data', 'demo_data.json');
const ADMIN_CREDENTIALS_PATH = path.join(ROOT, 'data', '.admin_credentials.json');
const ADMIN_CREDENTIALS_TEMP_PATH = `${ADMIN_CREDENTIALS_PATH}.tmp`;
const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000;
const ADMIN_SESSION_COOKIE = 'cloudwiseAdminSession';
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_LOGIN_MAX_FAILURES = 5;
const ADMIN_LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const adminAccessKey = process.env.ADMIN_ACCESS_KEY || '';
const adminSessions = new Map();
const adminLoginFailures = new Map();
const adminCredentials = loadAdminCredentials();
const ENV = {
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'no-reply@cloudwise.local',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  AI_PROVIDER: process.env.AI_PROVIDER || 'none',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini'
};

function ensureDataFile() {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify({
      user: {
        id: 'demo-user',
        name: 'Abhijeet Shinde',
        email: 'demo@cloudwise.ai',
        role: 'user',
        country: 'India',
        countryCode: '+91',
        phone: '9876543210'
      },
      subscription: {
        id: 'plan-growth',
        planId: 'growth',
        planName: 'Growth Storage',
        status: 'active',
        currency: 'USD',
        storageCapacityGb: 5000,
        usedStorageGb: 1470,
        availableStorageGb: 3530,
        monthlyCostUsd: 54,
        estimatedCostUsd: 54,
        trend: [
          { label: 'Jan', used: 1100 },
          { label: 'Feb', used: 1180 },
          { label: 'Mar', used: 1250 },
          { label: 'Apr', used: 1325 },
          { label: 'May', used: 1380 },
          { label: 'Jun', used: 1470 }
        ],
        costTrend: [
          { label: 'Jan', value: 38 },
          { label: 'Feb', value: 43 },
          { label: 'Mar', value: 46 },
          { label: 'Apr', value: 49 },
          { label: 'May', value: 52 },
          { label: 'Jun', value: 54 }
        ],
        simulated: true
      },
      plans: [
        { id: 'starter', name: 'Starter', priceUsd: 19, capacityGb: 500, status: 'available', description: 'Best for small projects and test workloads.' },
        { id: 'growth', name: 'Growth Storage', priceUsd: 54, capacityGb: 5000, status: 'current', description: 'Balanced plan for active file storage and reporting.' },
        { id: 'scale', name: 'Scale', priceUsd: 99, capacityGb: 15000, status: 'available', description: 'For scaling workloads, archive, and larger reporting history.' },
        { id: 'enterprise', name: 'Enterprise', priceUsd: 189, capacityGb: 50000, status: 'available', description: 'High-capacity, premium support, and compliance controls.' }
      ],
      usageHistory: [
        { date: '2025-06-01', usedGb: 1320, costUsd: 49 },
        { date: '2025-06-15', usedGb: 1350, costUsd: 50 },
        { date: '2025-07-01', usedGb: 1390, costUsd: 51 },
        { date: '2025-07-15', usedGb: 1425, costUsd: 52 },
        { date: '2025-08-01', usedGb: 1440, costUsd: 53 },
        { date: '2025-08-15', usedGb: 1465, costUsd: 54 },
        { date: '2025-09-01', usedGb: 1470, costUsd: 54 }
      ],
      files: [
        { id: 'f-101', name: 'monthly-storage-summary.csv', type: 'csv', uploadedAt: '2025-09-14T10:00:00Z', sizeMb: 1.1 },
        { id: 'f-102', name: 'quarterly-report.pdf', type: 'pdf', uploadedAt: '2025-09-09T09:30:00Z', sizeMb: 2.3 },
        { id: 'f-103', name: 'security-audit.xlsx', type: 'xlsx', uploadedAt: '2025-08-29T14:00:00Z', sizeMb: 1.8 },
        { id: 'f-104', name: 'storage-trends.json', type: 'json', uploadedAt: '2025-08-17T07:15:00Z', sizeMb: 0.4 },
        { id: 'f-105', name: 'backup-log.txt', type: 'txt', uploadedAt: '2025-08-05T18:45:00Z', sizeMb: 0.3 }
      ],
      reports: [
        { id: 'r-201', name: 'June usage report', type: 'usage', createdAt: '2025-06-01T00:00:00Z', status: 'ready' },
        { id: 'r-202', name: 'July cost summary', type: 'cost', createdAt: '2025-07-01T00:00:00Z', status: 'ready' },
        { id: 'r-203', name: 'August storage review', type: 'storage', createdAt: '2025-08-01T00:00:00Z', status: 'ready' }
      ],
      chatHistory: [
        { role: 'assistant', message: 'CloudWise can explain current storage load, plan upgrades, and recent usage trends.' }
      ],
      verification: { userId: null, requestId: null, codeHash: null, expiresAt: 0, attemptsRemaining: 0, used: false, issuedAt: null },
      simulated: true
    }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

let state = ensureDataFile();
if (!Array.isArray(state.cancellationRequests)) state.cancellationRequests = [];
if (!Array.isArray(state.migrationRequests)) state.migrationRequests = [];
if (!Array.isArray(state.issuedCancellationTokenHashes)) {
  state.issuedCancellationTokenHashes = state.cancellationRequests
    .map((request) => request.tokenHash)
    .filter((tokenHash) => typeof tokenHash === 'string');
}

for (const key of ['hostingRequests','storageRequests']) if (!Array.isArray(state[key])) state[key]=[];

function saveState() {
  fs.writeFileSync(DATA_PATH+'.tmp', JSON.stringify(state, null, 2), {mode:0o600});
  fs.renameSync(DATA_PATH+'.tmp',DATA_PATH);
}

function issueUniqueRequestToken(track) {
  const prefixes = {
    hosting: ['1','2','3'],
    cancellation: ['4','5','6'],
    storage: ['6','7','8','9'],
    migration: ['0']
  }[track];
  if (!prefixes) throw new Error('Unknown request token track');
  const candidateAt = (index) => prefixes[Math.floor(index / 100000)] + String(index % 100000).padStart(5, '0');
  const issuedHashes = new Set(state.issuedCancellationTokenHashes);
  for(const r of [...state.hostingRequests,...state.storageRequests]) if(r.tokenHash) issuedHashes.add(r.tokenHash);
  state.cancellationRequests.forEach((request) => {
    if (typeof request.tokenHash === 'string') issuedHashes.add(request.tokenHash);
  });
  state.migrationRequests.forEach((request) => {
    if (typeof request.tokenHash === 'string') issuedHashes.add(request.tokenHash);
  });
  if (state.verification && typeof state.verification.tokenHash === 'string') {
    issuedHashes.add(state.verification.tokenHash);
  }

  const tokenCount = prefixes.length * 100000;

  let token;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = candidateAt(crypto.randomInt(tokenCount));
    const candidateHash = crypto.createHash('sha256').update(candidate).digest('hex');
    if (!issuedHashes.has(candidateHash)) {
      token = candidate;
      break;
    }
  }

  if (!token) {
    const start = crypto.randomInt(tokenCount);
    for (let offset = 0; offset < tokenCount; offset += 1) {
      const candidate = candidateAt((start + offset) % tokenCount);
      const candidateHash = crypto.createHash('sha256').update(candidate).digest('hex');
      if (!issuedHashes.has(candidateHash)) {
        token = candidate;
        break;
      }
    }
  }

  if (!token) return null;

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  state.issuedCancellationTokenHashes.push(tokenHash);
  return { token, tokenHash };
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-User-Id'
  });
  res.end(JSON.stringify(payload));
}

function getUserId(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7);
  return req.headers['x-user-id'] || 'demo-user';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));
}

function createReportSummary() {
  const { subscription, usageHistory } = state;
  const latestUsage = usageHistory[usageHistory.length - 1] || { usedGb: 0, costUsd: 0 };
  const previousUsage = usageHistory[usageHistory.length - 2] || latestUsage;
  const deltaGb = Number(latestUsage.usedGb || 0) - Number(previousUsage.usedGb || 0);
  const deltaCost = Number(latestUsage.costUsd || 0) - Number(previousUsage.costUsd || 0);
  const summary = {
    planName: subscription.planName,
    planStatus: subscription.status,
    capacityGb: subscription.storageCapacityGb,
    usedGb: subscription.usedStorageGb,
    availableGb: subscription.availableStorageGb,
    monthlyCostUsd: subscription.monthlyCostUsd,
    estimatedStorageGrowthGb: deltaGb,
    estimatedCostDeltaUsd: deltaCost,
    historicalUsage: usageHistory,
    generatedAt: new Date().toISOString(),
    simulated: true
  };
  return summary;
}


const customerSessions = new Map();

function getCustomerProfile(req) {
  const match = String(req.headers.cookie || '')
    .match(/(?:^|;\s*)cloudwise_customer=([a-f0-9]{64})(?:;|$)/);

  if (!match) return null;

  const session = customerSessions.get(match[1]);

  if (!session || session.expiresAt < Date.now()) {
    customerSessions.delete(match[1]);
    return null;
  }

  const file = path.join(ROOT,'data','.user_accounts.json');

  if (!fs.existsSync(file)) return null;

  const db = JSON.parse(fs.readFileSync(file,'utf8'));

  const user=db.users[session.email];
  return user?.status==='active' ? user.profile : null;
}


function emailConfigured() {
  return Boolean(ENV.SMTP_HOST && ENV.SMTP_USER && ENV.SMTP_PASS && process.env.SMTP_FROM);
}
let mailTransport;
const mailLimits = new Map();
async function sendEmail(to, subject, body) {
  if (!emailConfigured()) return {sent:false, simulated:true, message:'Email not configured. Save your token on screen.'};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to || '') || /[\r\n,;<>]/.test(to)) return {sent:false, message:'No valid recipient email.'};
  const now=Date.now(); for(const [k,v] of mailLimits) if(v.until<=now) mailLimits.delete(k);
  const key=to.toLowerCase(); const limit=mailLimits.get(key)||{count:0,until:now+3600000};
  if(limit.count>=5 || mailLimits.size>=1000) return {sent:false,message:'Email rate limit reached. Save your token on screen.'};
  limit.count++; mailLimits.set(key,limit);
  try {
    mailTransport ||= require('nodemailer').createTransport({host:ENV.SMTP_HOST,port:ENV.SMTP_PORT,secure:ENV.SMTP_PORT===465,requireTLS:ENV.SMTP_PORT!==465,auth:{user:ENV.SMTP_USER,pass:ENV.SMTP_PASS},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
    const info=await mailTransport.sendMail({from:{name:'CloudWise AI',address:ENV.SMTP_FROM},to,subject,text:body});
    return {sent:info.accepted.length>0,simulated:false,message:info.accepted.length?'Email accepted by mail server.':'Email not accepted.'};
  } catch(e) { console.error('SMTP delivery failed:', {
      code: e.code,
      responseCode: e.responseCode,
      command: e.command
    }); return {sent:false,simulated:false,message:'Email delivery failed. Save your token on screen.'}; }
}
async function requestEmail(email, type, requestId, token) {
  return sendEmail(email, 'CloudWise AI | '+type+' confirmation', `Your ${type} request has been submitted.\nRequest ID: ${requestId}\nTracking token: ${token}\nKeep this token private.\n\nCloudWise AI`);
}

async function generateAiReply(message) {
  const lower = String(message || '').toLowerCase();
  const { subscription, plans } = state;

  if (ENV.AI_PROVIDER === 'openai' && ENV.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ENV.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: ENV.OPENAI_MODEL,
          messages: [
            { role: 'system', content: 'You are a CloudWise AI assistant. Answer using only the available storage and subscription data from the current application. Never invent storage or pricing values. If no backend data is available, say that the provider is not configured.' },
            { role: 'user', content: message }
          ],
          temperature: 0.3
        })
      });
      if (!response.ok) {
        throw new Error('AI provider responded with an error');
      }
      const payload = await response.json();
      return payload.choices?.[0]?.message?.content || 'The AI provider did not return a usable response.';
    } catch (error) {
      return 'The external AI provider is currently unavailable. The workflow is using the local CloudWise fallback response.';
    }
  }

  if (lower.includes('price') || lower.includes('pricing') || lower.includes('plan')) {
    const planList = plans.map((plan) => `${plan.name}: ${formatCurrency(plan.priceUsd)}/mo (${plan.capacityGb} GB)`).join('; ');
    return `Available plans: ${planList}. The current plan is ${subscription.planName} at ${formatCurrency(subscription.monthlyCostUsd)}/month.`;
  }

  if (lower.includes('storage') || lower.includes('usage')) {
    return `Your account has ${subscription.usedStorageGb} GB used out of ${subscription.storageCapacityGb} GB capacity, leaving ${subscription.availableStorageGb} GB available. Storage growth is estimated to be based on the current usage trend.`;
  }

  if (lower.includes('report') || lower.includes('cost intelligence')) {
    return `The cost intelligence report indicates a current monthly cost of ${formatCurrency(subscription.monthlyCostUsd)} and a storage trend that is trending upward. The latest usage snapshot is ${subscription.usedStorageGb} GB used. Use the cost page to download or print the report.`;
  }

  if (lower.includes('cancel') || lower.includes('subscription')) {
    return `To cancel a subscription, go through the secure verification flow in the settings area. The backend generates a single-use six-digit code and sends it to the registered email address before processing the cancellation.`;
  }

  if (lower.includes('file')) {
    return `You can search by filename in the search interface and filter by file type and upload date. Current matching records include ${state.files.length} files with recent usage history and report summaries.`;
  }

  return 'I can explain your storage plan, usage numbers, cost trends, available plans, report summaries, and the cancellation flow. Please ask a question about storage, pricing, or billing.';
}

function routeStatic(req, res, pathname) {
  let requestedPath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(ROOT, requestedPath.replace(/^\//, ''));
  const resolvedPath = path.resolve(filePath);
  const relativePath = path.relative(ROOT, resolvedPath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    sendJson(res, 403, { ok: false, message: 'Forbidden.' });
    return;
  }
  const protectedFiles = [DATA_PATH, path.join(ROOT, '.env'), ADMIN_CREDENTIALS_PATH, ADMIN_CREDENTIALS_TEMP_PATH];
  if (protectedFiles.some((filePath) => path.resolve(filePath).toLowerCase() === resolvedPath.toLowerCase())) {
    sendJson(res, 404, { ok: false, message: 'Page not found.' });
    return;
  }
  if (relativePath.endsWith('.bak') || relativePath.endsWith('.tmp') || relativePath.split(path.sep).some(x => x.startsWith('.')) || ['backend','node_modules'].includes(relativePath.split(path.sep)[0]) || ['server.js','env.example','claro-server.js'].includes(relativePath)) { sendJson(res, 404, {ok:false,message:'Not found'}); return; }
  const requestedPage = path.basename(resolvedPath).toLowerCase();
  if(requestedPage.endsWith('.html') && !['index.html','login.html','user-login.html','forgot-password.html','admin-gate.html','admin-dashboard.html','admin-login.html','admin-info.html'].includes(requestedPage)){
    res.setHeader('Cache-Control','no-store');
    if(!getCustomerProfile(req)){res.writeHead(302,{Location:'/user-login.html'});return res.end();}
  }
  const isAdminPage = ['admin-login.html', 'admin-info.html', 'admin-dashboard.html'].includes(requestedPage);
  const adminSession = isAdminPage ? getAdminSession(req) : null;
  const authorizedAdminPage = requestedPage === 'admin-login.html'
    ? Boolean(adminSession)
    : ['admin-info.html','admin-dashboard.html'].includes(requestedPage)
      ? Boolean(adminSession && adminSession.adminId)
      : true;
  if (isAdminPage && !authorizedAdminPage) {
    if (!adminSession) clearAdminSession(res);
    const destination = adminSession ? '/admin-login.html' : '/admin-gate.html';
    res.writeHead(302, { Location: destination, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  fs.stat(resolvedPath, (error, stats) => {
    if (error || !stats.isFile()) {
      const fallback = path.join(ROOT, 'index.html');
      fs.readFile(fallback, 'utf8', (readErr, html) => {
        if (readErr) {
          sendJson(res, 404, { ok: false, message: 'Page not found.' });
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
      });
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.txt': 'text/plain; charset=utf-8'
    }[ext] || 'application/octet-stream';

    fs.readFile(resolvedPath, (readErr, data) => {
      if (readErr) {
        sendJson(res, 500, { ok: false, message: 'Unable to serve file.' });
        return;
      }
      const headers = { 'Content-Type': mime };
      if (isAdminPage) headers['Cache-Control'] = 'no-store';
      res.writeHead(200, headers);
      res.end(data);
    });
  });
}

function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Request body too large')); return;
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (error) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function getCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return cookie ? cookie.slice(name.length + 1) : '';
}

function loadAdminCredentials() {
  try {
    const credentials = JSON.parse(fs.readFileSync(ADMIN_CREDENTIALS_PATH, 'utf8'));
    if (!credentials || typeof credentials !== 'object' || Array.isArray(credentials)) {
      throw new Error('Invalid admin credentials file format.');
    }
    return credentials;
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function saveAdminCredentials() {
  const directory = path.dirname(ADMIN_CREDENTIALS_PATH);
  if (!fs.existsSync(directory)) fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(ADMIN_CREDENTIALS_TEMP_PATH, JSON.stringify(adminCredentials, null, 2), { mode: 0o600 });
  fs.renameSync(ADMIN_CREDENTIALS_TEMP_PATH, ADMIN_CREDENTIALS_PATH);
}

function getAdminSession(req) {
  const token = getCookie(req, ADMIN_SESSION_COOKIE);
  const session = adminSessions.get(token);
  if (!token || !session) return null;
  if (session.expiresAt <= Date.now()) {
    adminSessions.delete(token);
    return null;
  }
  return session;
}

function setAdminSessionCookie(req, res, token) {
  const secureCookie = req.socket.encrypted ? ' Secure;' : '';
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict;${secureCookie} Max-Age=${ADMIN_SESSION_TTL_MS / 1000}`);
}

function clearAdminSession(res) {
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

const accountPath = path.join(ROOT,'data','.user_accounts.json');
const readAccounts = () => fs.existsSync(accountPath)
  ? JSON.parse(fs.readFileSync(accountPath,'utf8')) : {users:{},pending:{}};
function writeAccounts(db) {
  fs.writeFileSync(accountPath+'.tmp',JSON.stringify(db),{mode:0o600});
  fs.renameSync(accountPath+'.tmp',accountPath);
}
const resetCodes = new Map();
function revokeCustomer(email) {
  resetCodes.delete(email);
  for (const [token,session] of customerSessions)
    if (session.email===email) customerSessions.delete(token);
}
async function manageCustomers(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail=(status,message)=>sendJson(res,status,{ok:false,message});
  try {
    if(!getAdminSession(req)?.adminId) return fail(401,'Sign in as an administrator.');
    if(req.method==='GET'){
      const db=readAccounts();
      const users=Object.entries(db.users).map(([email,u])=>({
        email,name:u.profile.name,blocked:u.status==='blocked',
        lastLogin:u.lastLogin,updated:u.accessUpdated,actor:u.accessAdmin
      }));
      return sendJson(res,200,{ok:true,users});
    }
    if(req.method!=='POST') return fail(405,'Use GET or POST.');
    if(req.headers['x-cloudwise-action']!=='manage' || req.headers['sec-fetch-site']==='cross-site')
      return fail(403,'Request rejected.');
    const body=await getRequestBody(req);
    const admin=getAdminSession(req)?.adminId;
    if(!admin) return fail(401,'Sign in again.');
    const email=String(body.email||'').trim().toLowerCase();
    const db=readAccounts();
    if(!Object.hasOwn(db.users,email)) return fail(404,'Account not found.');
    const u=db.users[email];
    if(body.action==='reset'){
      if(u.status!=='active') return fail(403,'Unblock the account first.');
      if(!emailConfigured()) return fail(503,'Configure SMTP in .env and restart CloudWise.');
      const code=crypto.randomBytes(12).toString('hex');
      const entry={digest:crypto.createHash('sha256').update(code).digest(),until:Date.now()+900000};
      resetCodes.set(email,entry);
      const result=await sendEmail(email,'CloudWise AI password reset',
        'Use Forgot password on the CloudWise user login page. Enter this single-use code in the old password or reset code field within 15 minutes.\n\n'+code+'\n\nIf you did not request this, ignore this message. Never share your code.');
      if(resetCodes.get(email)!==entry) return fail(409,'This code is no longer valid.');
      if(!result.sent){resetCodes.delete(email);return fail(502,'Email failed. Check SMTP settings and sending limits.');}
      return sendJson(res,200,{ok:true,message:'Reset email accepted by the mail server.'});
    }
    if(!['block','unblock'].includes(body.action)) return fail(400,'Invalid action.');
    const blocked=body.action==='block';
    if((u.status==='blocked')!==blocked){
      u.status=blocked?'blocked':'active';
      u.accessUpdated=new Date().toISOString();
      u.accessAdmin=admin;
      writeAccounts(db);
    }
    if(blocked) revokeCustomer(email);
    return sendJson(res,200,{ok:true,message:email+(blocked?' blocked.':' unblocked. Sign-in is available again.')});
  } catch {return fail(500,'Could not process the account request.');}
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  if(pathname==='/api/admin/users') return manageCustomers(req,res);
  if(pathname.startsWith('/api/')) res.setHeader('Cache-Control','no-store');
  const privateApi=['/api/profile','/api/dashboard','/api/cloud-migrations','/api/search','/api/service-requests'].includes(pathname)
    || /^\/api\/(subscriptions|reports|backend)(\/|$)/.test(pathname);
  if(privateApi && !getCustomerProfile(req))
    return sendJson(res,401,{ok:false,message:'Please sign in again.'});
  if (pathname === '/api/admin/customer-history') {
    if (req.method !== 'GET') return sendJson(res,405,{ok:false,message:'GET required'});
    if (!getAdminSession(req)?.adminId) return sendJson(res,401,{ok:false,message:'Admin login required'});
    res.setHeader('Cache-Control','no-store');
    try {
      const file=path.join(ROOT,'data','.user_accounts.json');
      const accounts=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).users||{}:{};
      const lists={Hosting:state.hostingRequests,Cancellation:state.cancellationRequests,Storage:state.storageRequests,Migration:state.migrationRequests};
      const fields=['requestId','fullName','email','phone','companyName','country','countryCode','provider','cloudProvider','sourceProvider','destinationProvider','storageGb','currentStorageGb','currentNeededStorageGb','storageToCancelGb','storageToMigrateGb','requestedCapacityAfterCancellationGb','duration','durationMonths','tier','estimatedRate','monthlyPrice','currency','platformName','categories','platformDescription','reason','cancellationType','migrationScope','status','createdAt'];
      const pending=new Set(Object.values(lists).flat().map(r=>r.tokenHash).filter(h=>typeof h==='string'));
      const tokens=new Map();
      // Existing tracking references are six decimal digits, not account passwords or OTPs.
      for(let i=0;i<1000000 && pending.size;i++) {
        const token=String(i).padStart(6,'0'), hash=crypto.createHash('sha256').update(token).digest('hex');
        if(pending.delete(hash)) tokens.set(hash,token);
      }
      const customers=Object.entries(accounts).map(([email,a])=>({email,name:a.profile?.name,phone:a.profile?.phone,country:a.profile?.country,countryCode:a.profile?.countryCode,status:a.status}));
      const records=Object.entries(lists).flatMap(([service,rows])=>rows.map(r=>({...Object.fromEntries(fields.filter(k=>r[k]!=null).map(k=>[k,r[k]])),service,trackingToken:tokens.get(r.tokenHash)||null})));
      return sendJson(res,200,{ok:true,customers,records});
    } catch {return sendJson(res,500,{ok:false,message:'Unable to load customer history'});}
  }

  if (pathname === '/api/admin/system-data') {
    if (req.method !== 'GET') return sendJson(res,405,{ok:false,message:'GET required'});
    if (!getAdminSession(req)?.adminId) return sendJson(res,401,{ok:false,message:'Admin login required'});
    res.setHeader('Cache-Control','no-store');
    try {
      const redact = value => JSON.parse(JSON.stringify(value, (key,val) => /password|hash|salt|secret|token|credential|access.?key|api.?key|verification/i.test(key) ? undefined : val));
      const file = path.join(ROOT,'data','.user_accounts.json');
      const accounts = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {};
      const data = redact({...state, customerAccounts:accounts.users||{}, pendingAdminRequests:accounts.pending||{}, enrolledAdmins:Object.keys(adminCredentials)});
      // Read the local analytics database without exposing a public Flask endpoint.
      const {execFile} = require('child_process');
      const python = fs.existsSync(path.join(ROOT,'backend','.venv','bin','python')) ? path.join(ROOT,'backend','.venv','bin','python') : 'python3';
      execFile(python,[path.join(ROOT,'backend','admin_snapshot.py')],{timeout:15000,maxBuffer:32*1024*1024},(err,stdout)=>{
        if(err) data.analyticsDatabase = {error:'Analytics database unavailable'};
        else {try {data.analyticsDatabase=redact(JSON.parse(stdout));} catch {data.analyticsDatabase={error:'Analytics snapshot unreadable'};}}
        return sendJson(res,200,{ok:true,data});
      });
    } catch {return sendJson(res,500,{ok:false,message:'Unable to read system data'});}
    return;
  }

  if (pathname === '/api/admin/logout' || pathname === '/api/admin/verify-token' || pathname === '/api/service-requests') {
    if (req.method !== 'POST') return sendJson(res,405,{ok:false,message:'POST required'});
    const origin=req.headers.origin;
    if(origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) return sendJson(res,403,{ok:false,message:'Invalid origin'});
    const session=getAdminSession(req);
    if(pathname === '/api/admin/logout') {
      adminSessions.delete(getCookie(req,ADMIN_SESSION_COOKIE)); clearAdminSession(res); return sendJson(res,200,{ok:true});
    }
    const body=await getRequestBody(req).catch(()=>({}));
    if(!body || typeof body !== 'object') return sendJson(res,400,{ok:false,message:'Invalid request'});
    if(pathname === '/api/admin/verify-token') {
      if(!session?.adminId) return sendJson(res,401,{ok:false,message:'Admin login required'});
      const key=`track:${req.socket.remoteAddress}:${session.adminId}`;
      const now=Date.now(); let limit=adminLoginFailures.get(key);
      if(!limit || limit.until<=now) {limit={count:0,until:now+60000};adminLoginFailures.set(key,limit);}
      if(++limit.count>10) return sendJson(res,429,{ok:false,message:'Too many attempts. Wait one minute.'});
      const lists={hosting:state.hostingRequests,storage:state.storageRequests,cancellation:state.cancellationRequests,migration:state.migrationRequests};
      if(!Object.hasOwn(lists,body.track)||!/^\d{6}$/.test(String(body.token))) return sendJson(res,400,{ok:false,message:'Invalid track or token'});
      const hash=crypto.createHash('sha256').update(String(body.token)).digest('hex');
      const found=lists[body.track].find(r=>r.tokenHash===hash);
      if(!found) return sendJson(res,404,{ok:false,message:'No matching request for this track'});
      const {tokenHash,...record}=found; return sendJson(res,200,{ok:true,data:record});
    }
    const track=body.track;
    if(!['hosting','storage'].includes(track)) return sendJson(res,400,{ok:false,message:'Invalid service type'});
    const fields=track==='hosting'?['fullName','email','phone','platformName','companyName','categories','platformDescription','duration','monthlyPrice','currency']:['fullName','email','provider','storageGb','durationMonths','tier','estimatedRate'];
    const record={}; for(const k of fields) record[k]=String(body[k]??'').trim().slice(0,1000);
    if(track==='hosting' && (!record.platformName||!record.companyName||!record.categories||!(Number(record.duration)>0))) return sendJson(res,400,{ok:false,message:'Complete hosting details'});
    if(track==='storage' && (!record.provider||!(Number(record.storageGb)>0)||!(Number(record.durationMonths)>0))) return sendJson(res,400,{ok:false,message:'Complete storage details'});
    if(record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) return sendJson(res,400,{ok:false,message:'Invalid email'});
    if (track === 'storage') {
      const customer = getCustomerProfile(req);

      if (!customer || !customer.email) {
        return sendJson(res,401,{
          ok:false,
          message:'Please log in before submitting a storage request.'
        });
      }

      record.email = String(customer.email).trim().toLowerCase();
      record.fullName = customer.name || record.fullName;
    }

    if (track === 'hosting') {
      const customer = getCustomerProfile(req);

      if (!customer || !customer.email) {
        return sendJson(res,401,{
          ok:false,
          message:'Please log in before submitting a hosting request.'
        });
      }

      record.email = String(customer.email).trim().toLowerCase();
      record.fullName = customer.name || record.fullName;
    }

    const issued=issueUniqueRequestToken(track); if(!issued) return sendJson(res,503,{ok:false,message:'Token unavailable'});
    const list=track==='hosting'?state.hostingRequests:state.storageRequests;
    const requestId=crypto.randomUUID(); list.push({...record,requestId,tokenHash:issued.tokenHash,status:'submitted',createdAt:new Date().toISOString()});
    try{saveState();}catch(e){list.pop();state.issuedCancellationTokenHashes=state.issuedCancellationTokenHashes.filter(h=>h!==issued.tokenHash);return sendJson(res,500,{ok:false,message:'Could not save request'});}
    const delivery=await requestEmail(record.email,track,requestId,issued.token);
    return sendJson(res,201,{ok:true,requestId,token:issued.token,delivery});
  }


  if (pathname === '/api/customer/session') {
    const profile = getCustomerProfile(req);

    if (!profile) {
      return sendJson(res,401,{
        ok:false,
        message:'Please log in again.'
      });
    }

    return sendJson(res,200,{ok:true,profile});
  }

  if (pathname === '/api/customer/email-request-bill') {
    if (req.method !== 'POST') return sendJson(res,405,{ok:false,message:'POST required'});
    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) return sendJson(res,403,{ok:false,message:'Invalid origin'});
    const profile = getCustomerProfile(req);
    if (!profile?.email) return sendJson(res,401,{ok:false,message:'Please log in again.'});
    try {
      const bill = await getRequestBody(req);
      const token = String(bill.token || '');
      const lists = {migration:state.migrationRequests,cancellation:state.cancellationRequests};
      if (!Object.hasOwn(lists,bill.track) || !/^\d{6}$/.test(token)) return sendJson(res,400,{ok:false,message:'Valid request type and token required.'});
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      const record = lists[bill.track].find(r => r.requestId === bill.requestId && r.tokenHash === hash && String(r.email).toLowerCase() === String(profile.email).toLowerCase());
      if (!record) return sendJson(res,403,{ok:false,message:'Request does not match your account. Use your registered email.'});
      const clean = value => String(value ?? 'Not supplied').replace(/[\r\n]/g,' ').slice(0,1000);
      const migration = bill.track === 'migration';
      const title = migration ? 'Migration Bill Summary' : 'Cancellation Confirmation';
      const lines = [title,'Customer: '+clean(record.fullName),'Email: '+clean(record.email),'Phone: '+clean(record.phone),'Country: '+clean(record.country),'Request ID: '+clean(record.requestId),'Tracking token: '+token,'Submitted: '+clean(record.createdAt),'Status: '+clean(record.status),'Current storage (GB): '+clean(record.currentStorageGb)];
      if (migration) lines.push('Source: '+clean(record.sourceProvider),'Destination: '+clean(record.destinationProvider),'Storage tier: '+clean(record.tier),'Scope: '+clean(record.migrationScope),'Storage to migrate (GB): '+clean(record.storageToMigrateGb),'Estimated destination storage (demo USD/month): '+(Number(record.currentStorageGb)*0.023).toFixed(2),'Estimate only; not a migration charge or payment receipt.');
      else lines.push('Provider: '+clean(record.cloudProvider),'Company: '+clean(record.companyName),'Cancellation type: '+clean(record.cancellationType),'Storage discontinued (GB): '+clean(record.cancellationType==='full'?record.currentStorageGb:record.storageToCancelGb),'Remaining capacity (GB): '+clean(record.requestedCapacityAfterCancellationGb));
      lines.push('Reason: '+clean(record.reason),'Keep your tracking token private.','CloudWise AI Team');
      const delivery = await sendEmail(profile.email,'CloudWise AI | '+title,lines.join('\n'));
      return sendJson(res,delivery.sent?200:502,{ok:delivery.sent,message:delivery.sent?'Email accepted by mail server.':delivery.message});
    } catch (error) { return sendJson(res,500,{ok:false,message:'Unable to email your request.'}); }
  }

  if (pathname === '/api/customer/email-hosting-bill') {
    if (req.method !== 'POST') {
      return sendJson(res,405,{ok:false,message:'POST required'});
    }

    const origin = req.headers.origin;
    if (origin &&
        origin !== `http://${req.headers.host}` &&
        origin !== `https://${req.headers.host}`) {
      return sendJson(res,403,{ok:false,message:'Invalid origin'});
    }

    const profile = getCustomerProfile(req);

    if (!profile || !profile.email) {
      return sendJson(res,401,{
        ok:false,
        message:'Please log in again.'
      });
    }

    try {
      const bill = await getRequestBody(req);
      const token = String(bill.token || '');

      if (!/^\d{6}$/.test(token)) {
        return sendJson(res,400,{
          ok:false,
          message:'Valid hosting token required.'
        });
      }

      const hash = crypto.createHash('sha256')
        .update(token).digest('hex');

      const record = state.hostingRequests.find(r =>
        r.requestId === bill.requestId &&
        r.tokenHash === hash &&
        String(r.email || '').trim().toLowerCase() ===
        String(profile.email).trim().toLowerCase()
      );

      if (!record) {
        return sendJson(res,403,{
          ok:false,
          message:'Hosting token does not match your request.'
        });
      }

      const clean = value =>
        String(value ?? '').replace(/[\r\n]/g,' ').slice(0,200);

      const monthly = Number(record.monthlyPrice);
      const duration = Number(record.duration);

      if (!Number.isFinite(monthly) || monthly < 0 ||
          !Number.isFinite(duration) || duration <= 0) {
        return sendJson(res,400,{
          ok:false,
          message:'Invalid hosting billing details.'
        });
      }

      const total = monthly * duration;
      const currency = clean(record.currency || 'INR');

      const body = [
        'CloudWise AI - Hosted Platform Bill',
        '',
        'Dear ' + clean(profile.name) + ',',
        '',
        'Thank you for choosing CloudWise AI.',
        '',
        'Customer: ' + clean(profile.name),
        'Email: ' + clean(profile.email),
        'Platform: ' + clean(record.platformName),
        'Company: ' + clean(record.companyName),
        'Categories: ' + clean(record.categories),
        'Monthly hosting rate: ' + monthly.toFixed(2) + ' ' + currency,
        'Hosting duration: ' + duration + ' month(s)',
        'Total amount: ' + total.toFixed(2) + ' ' + currency,
        '',
        'Your unique reference token: ' + token,
        'Request ID: ' + clean(record.requestId),
        '',
        'Please keep your token private.',
        'This is a cost summary, not a payment receipt.',
        '',
        'Best regards,',
        'CloudWise AI Team'
      ].join('\n');

      const delivery = await sendEmail(
        profile.email,
        'CloudWise AI | Your Hosted Platform Bill',
        body
      );

      return sendJson(res,delivery.sent ? 200 : 502,{
        ok:delivery.sent,
        message:delivery.sent
          ? 'Hosting bill accepted by mail server for ' + profile.email
          : delivery.message
      });

    } catch (error) {
      console.error('Hosting bill email failed:', error.code || error.name);

      return sendJson(res,500,{
        ok:false,
        message:'Unable to email hosting bill.'
      });
    }
  }

  if (pathname === '/api/customer/email-bill') {
    if (req.method !== 'POST') {
      return sendJson(res,405,{ok:false,message:'POST required'});
    }

    const profile = getCustomerProfile(req);

    if (!profile) {
      return sendJson(res,401,{
        ok:false,
        message:'Please log in again before emailing your bill.'
      });
    }

    try {
      const bill = await getRequestBody(req);

      const trackingToken = String(bill.token || '');

      if (!/^\d{6}$/.test(trackingToken)) {
        return sendJson(res,400,{
          ok:false,
          message:'Valid tracking token required.'
        });
      }

      const trackingHash = crypto
        .createHash('sha256')
        .update(trackingToken)
        .digest('hex');

      const storageRequest = state.storageRequests.find(r =>
        r.requestId === bill.requestId &&
        r.tokenHash === trackingHash &&
        String(r.email || '').trim().toLowerCase() ===
        String(profile.email || '').trim().toLowerCase()
      );

      if (!storageRequest) {
        return sendJson(res,403,{
          ok:false,
          message:'Tracking token does not match your storage request.'
        });
      }

      const clean = value =>
        String(value ?? '').replace(/[\r\n]/g,' ').slice(0,200);

      const body = [
        'CloudWise AI - Cloud Storage Cost Summary',
        '',
        'Dear ' + clean(profile.name) + ',',
        '',
        'Thank you for choosing CloudWise AI.',
        '',
        'Customer: ' + clean(profile.name),
        'Email: ' + clean(profile.email),
        'Provider: ' + clean(bill.provider),
        'Storage: ' + clean(bill.storage) + ' GB',
        'Duration: ' + clean(bill.duration),
        'Estimated total: ' + clean(bill.total),
        '',
        'Your unique tracking token: ' + trackingToken,
        'Request ID: ' + clean(storageRequest.requestId),
        'Please keep your tracking token private.',
        '',
        'This is an estimated cost summary, not a payment receipt.',
        '',
        'Best regards,',
        'CloudWise AI Team'
      ].join('\n');

      const delivery = await sendEmail(
        profile.email,
        'CloudWise AI | Your Cloud Storage Bill',
        body
      );

      return sendJson(res,delivery.sent ? 200 : 502,{
        ok:delivery.sent,
        message:delivery.sent
          ? 'Bill accepted by mail server for ' + profile.email
          : delivery.message
      });

    } catch (err) {
      return sendJson(res,500,{
        ok:false,
        message:'Unable to email your bill.'
      });
    }
  }

  if (pathname.startsWith('/api/user-auth/')) {
    if(req.method !== 'POST') return sendJson(res,405,{message:'POST required'});
    try {
      const b=await getRequestBody(req), action=pathname.split('/').pop();
      const email=String(b.email||'').trim().toLowerCase(), password=String(b.password||'');
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length>256) return sendJson(res,400,{message:'Invalid email or password'});
      const file=path.join(ROOT,'data','.user_accounts.json');
      const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{users:{},pending:{}};
      const hash=(pwd,salt)=>crypto.scryptSync(pwd,salt,64).toString('hex');
      const credential=pwd=>{const salt=crypto.randomBytes(16).toString('hex');return {salt,hash:hash(pwd,salt)};};
      const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(file+'.tmp',file);};
      const profile={name:String(b.name||'').trim(),email,phone:String(b.phone||''),country:String(b.country||''),countryCode:String(b.countryCode||''),role:'user',storage:'100 GB'};
      const user=db.users[email];
      if(user?.status==='blocked') return sendJson(res,403,{message:'This email is blocked. Contact an administrator.'});
      if(action==='register'||action==='admin-request'){
        if(password.length<(action==='register'?8:12)||!profile.name||!profile.phone||!profile.country) return sendJson(res,400,{message:'Complete all fields and use a strong password (12 characters for admins).'});
        if(action==='register'&&password!==b.confirmation) return sendJson(res,400,{message:'Passwords do not match'});
        const target=action==='register'?db.users:db.pending;
        if(target[email]) return sendJson(res,409,{message:'Account or request already exists'});
        target[email]={profile,...credential(password),status:action==='register'?'active':'pending_main_admin_verification'};save();return sendJson(res,200,{ok:true});
      }
      const reset=resetCodes.get(email);
      const validCode=action==='reset' && reset && reset.until>Date.now() &&
        crypto.timingSafeEqual(reset.digest,crypto.createHash('sha256').update(password).digest());
      if(!user||!validCode&&!crypto.timingSafeEqual(Buffer.from(hash(password,user.salt),'hex'),Buffer.from(user.hash,'hex'))) return sendJson(res,401,{message:'Incorrect email or password'});
      if(action==='reset') {const pwd=String(b.newPassword||'');if(pwd.length<8||pwd.length>256)return sendJson(res,400,{message:'Use 8 to 256 characters'});Object.assign(user,credential(pwd));save();revokeCustomer(email);return sendJson(res,200,{ok:true});}
      
       if(action==='login') {
         user.lastLogin=new Date().toISOString();save();
         const token = crypto.randomBytes(32).toString('hex');
         customerSessions.set(token, {
           email: user.profile.email,
           expiresAt: Date.now() + 8 * 60 * 60 * 1000
         });
         res.setHeader('Set-Cookie',
           'cloudwise_customer=' + token +
           '; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800');
         return sendJson(res,200,{ok:true,profile:user.profile});
       }

      return sendJson(res,404,{message:'Unknown action'});
    } catch(err){return sendJson(res,500,{message:'Authentication request failed'});}
  }
  if (pathname.startsWith('/api/backend/')) {
    const upstream = http.request(new URL('/api/' + pathname.slice('/api/backend/'.length) + parsedUrl.search, 'http://127.0.0.1:5001'), {method:req.method, headers:{...req.headers, host:'127.0.0.1:5001'}}, r => {res.writeHead(r.statusCode,r.headers); r.pipe(res);});
    upstream.on('error', () => sendJson(res,503,{error:'Python backend unavailable. Start backend/run.py.'}));
    req.pipe(upstream); return;
  }
  if (pathname === '/api/claro' || pathname === '/api/alexa' || pathname === '/api/chatbot') {
    if(req.method !== 'POST') return sendJson(res,405,{error:'POST required'});
    const body = await getRequestBody(req).catch(()=>({}));
    const result = await require('./claro-server').answer(body);
    return sendJson(res,200,{ok:true,data:result});
  }
  if (pathname === '/api/cloud-pricing') {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' });
      res.end();
      return;
    }
    try {
      const pricing = await getCloudPricing(parsedUrl.searchParams.get('tier') || '');
      sendJson(res, 200, { ok: true, data: pricing });
    } catch (error) {
      sendJson(res, 400, { ok: false, message: error.message });
    }
    return;
  }

  if (pathname === '/api/admin/gate') {
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST' });
      res.end();
      return;
    }

    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) {
      sendJson(res, 403, { ok: false, message: 'Admin sign-in request rejected.' });
      return;
    }

    if (!/^\d{8}$/.test(adminAccessKey)) {
      sendJson(res, 503, { ok: false, message: 'Admin sign-in is not configured. Set ADMIN_ACCESS_KEY to an 8-digit PIN and restart the server.' });
      return;
    }

    const clientAddress = req.socket.remoteAddress || 'unknown';
    const failureState = adminLoginFailures.get(clientAddress);
    if (failureState && failureState.lockedUntil > Date.now()) {
      sendJson(res, 429, { ok: false, message: 'Too many failed attempts. Please try again later.' });
      return;
    }

    let body;
    try {
      body = await getRequestBody(req);
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Unable to read the admin sign-in request.' });
      return;
    }

    const providedKey = Buffer.from(String(body.accessKey || ''), 'utf8');
    const configuredKey = Buffer.from(adminAccessKey, 'utf8');
    const matches = crypto.timingSafeEqual(
      crypto.createHash('sha256').update(providedKey).digest(),
      crypto.createHash('sha256').update(configuredKey).digest()
    );
    if (!matches) {
      const failures = (failureState && !failureState.lockedUntil ? failureState.failures : 0) + 1;
      adminLoginFailures.set(clientAddress, {
        failures,
        lockedUntil: failures >= ADMIN_LOGIN_MAX_FAILURES ? Date.now() + ADMIN_LOGIN_LOCKOUT_MS : 0
      });
      sendJson(res, 401, { ok: false, message: 'The admin PIN is incorrect.' });
      return;
    }

    adminLoginFailures.delete(clientAddress);
    const now = Date.now();
    adminSessions.forEach((session, sessionToken) => {
      if (session.expiresAt <= now) adminSessions.delete(sessionToken);
    });
    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, { expiresAt: now + ADMIN_SESSION_TTL_MS, adminId: null });
    setAdminSessionCookie(req, res, token);
    sendJson(res, 200, { ok: true });
    return;
  }

  const adminAccountMatch = pathname.match(/^\/api\/admin\/accounts\/(admin-[1-4])\/(status|setup|login)$/);
  if (adminAccountMatch) {
    const [, adminId, action] = adminAccountMatch;
    const session = getAdminSession(req);
    if (!session) {
      sendJson(res, 401, { ok: false, message: 'Enter the admin access PIN before continuing.' });
      return;
    }

    if (req.method !== (action === 'status' ? 'GET' : 'POST')) {
      res.writeHead(405, { Allow: action === 'status' ? 'GET' : 'POST' });
      res.end();
      return;
    }

    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) {
      sendJson(res, 403, { ok: false, message: 'Admin sign-in request rejected.' });
      return;
    }

    if (action === 'status') {
      sendJson(res, 200, {
        ok: true,
        enrolled: Boolean(adminCredentials[adminId]),
        authenticated: session.adminId === adminId
      });
      return;
    }

    const clientAddress = req.socket.remoteAddress || 'unknown';
    const failureKey = `${clientAddress}:${adminId}`;
    const failureState = adminLoginFailures.get(failureKey);
    if (failureState && failureState.lockedUntil > Date.now()) {
      sendJson(res, 429, { ok: false, message: 'Too many failed attempts. Please try again later.' });
      return;
    }

    let body;
    try {
      body = await getRequestBody(req);
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Unable to read the admin sign-in request.' });
      return;
    }

    const failAuthentication = (message) => {
      const failures = (failureState && !failureState.lockedUntil ? failureState.failures : 0) + 1;
      adminLoginFailures.set(failureKey, {
        failures,
        lockedUntil: failures >= ADMIN_LOGIN_MAX_FAILURES ? Date.now() + ADMIN_LOGIN_LOCKOUT_MS : 0
      });
      sendJson(res, 401, { ok: false, message });
    };

    if (action === 'setup') {
      if (adminCredentials[adminId]) {
        sendJson(res, 409, { ok: false, message: 'This admin account already has a password. Sign in instead.' });
        return;
      }
      const password = String(body.password || '');
      const confirmation = String(body.confirmation || '');
      if (password.length < 12 || password.length > 256) {
        sendJson(res, 400, { ok: false, message: 'Use a password between 12 and 256 characters.' });
        return;
      }
      if (password !== confirmation) {
        sendJson(res, 400, { ok: false, message: 'The passwords do not match.' });
        return;
      }
      const salt = crypto.randomBytes(16);
      let passwordHash;
      try {
        passwordHash = await new Promise((resolve, reject) => {
          crypto.scrypt(password, salt, 64, (error, derivedKey) => error ? reject(error) : resolve(derivedKey));
        });
      } catch (error) {
        sendJson(res, 500, { ok: false, message: 'Unable to securely process the password. Please try again.' });
        return;
      }
      if (adminCredentials[adminId]) {
        sendJson(res, 409, { ok: false, message: 'This admin account was set up in another request. Please try signing in.' });
        return;
      }
      adminCredentials[adminId] = { salt: salt.toString('hex'), hash: passwordHash.toString('hex') };
      try {
        saveAdminCredentials();
      } catch (error) {
        delete adminCredentials[adminId];
        console.error('Unable to save admin credentials:', error);
        sendJson(res, 500, { ok: false, message: 'The password could not be saved. Check the server data folder permissions.' });
        return;
      }
      adminLoginFailures.delete(failureKey);
      session.adminId = adminId;
      sendJson(res, 200, { ok: true });
      return;
    }

    const storedCredential = adminCredentials[adminId];
    if (!storedCredential) {
      sendJson(res, 409, { ok: false, message: 'Set a password for this admin account before signing in.' });
      return;
    }
    const password = String(body.password || '');
    if (password.length < 12 || password.length > 256) {
      failAuthentication('The password is incorrect.');
      return;
    }
    let suppliedHash;
    try {
      suppliedHash = await new Promise((resolve, reject) => {
        crypto.scrypt(password, Buffer.from(storedCredential.salt, 'hex'), 64, (error, derivedKey) => error ? reject(error) : resolve(derivedKey));
      });
    } catch (error) {
      sendJson(res, 500, { ok: false, message: 'Unable to securely verify the password. Please try again.' });
      return;
    }
    const storedHash = Buffer.from(storedCredential.hash, 'hex');
    if (storedHash.length !== suppliedHash.length || !crypto.timingSafeEqual(suppliedHash, storedHash)) {
      failAuthentication('The password is incorrect.');
      return;
    }
    adminLoginFailures.delete(failureKey);
    session.adminId = adminId;
    sendJson(res, 200, { ok: true });
    return;
  }

  if (pathname === '/api/admin/session') {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' });
      res.end();
      return;
    }
    const session = getAdminSession(req);
    sendJson(res, session ? 200 : 401, {
      ok: Boolean(session && session.adminId),
      adminId: session && session.adminId ? session.adminId : null
    });
    return;
  }

  if (pathname === '/api/health') {
    sendJson(res, 200, { ok: true, status: 'ready', provider: process.env.GROQ_API_KEY ? 'Groq' : 'none', emailConfigured: emailConfigured() });
    return;
  }

  if (pathname === '/api/profile') {
    const user = state.user;
    sendJson(res, 200, { ok: true, user: { ...user, simulated: true } });
    return;
  }

  if (pathname === '/api/dashboard') {
    const payload = {
      ok: true,
      data: {
        user: state.user,
        subscription: state.subscription,
        report: createReportSummary(),
        planStatus: state.subscription.status,
        simulated: true,
        generatedAt: new Date().toISOString()
      }
    };
    sendJson(res, 200, payload);
    return;
  }

  if (pathname === '/api/subscriptions') {
    sendJson(res, 200, {
      ok: true,
      data: {
        current: state.subscription,
        plans: state.plans,
        status: state.subscription.status,
        pendingCancellation: Boolean(state.verification && state.verification.requestId && !state.verification.used),
        simulated: true
      }
    });
    return;
  }

  if (pathname === '/api/subscriptions/cancellation-requests' && req.method === 'POST') {
    let body;
    try {
      body = await getRequestBody(req);
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Unable to read the cancellation request.' });
      return;
    }

    const fullName = String(body.fullName || '').trim();
    const companyName = String(body.companyName || 'Not supplied').trim();
    const owner=getCustomerProfile(req);
    if(!owner) return sendJson(res,401,{ok:false,message:'Please sign in again.'});
    const email=owner.email;
    const phone = String(body.phone || '').trim();
    const reason = String(body.reason || '').trim();
    const currentStorageGb = Number(body.currentStorageGb);
    const currentNeededStorageGb = Number(body.currentNeededStorageGb);
    const cancellationType = String(body.cancellationType || '');
    const storageToCancelGb = cancellationType === 'partial' ? Number(body.storageToCancelGb) : null;
    if (
      fullName.length < 2 || fullName.length > 120 ||
      companyName.length < 2 || companyName.length > 120 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !/^\+?[0-9\s().-]{7,25}$/.test(phone) ||
      reason.length < 3 || reason.length > 1000 ||
      !Number.isFinite(currentStorageGb) || currentStorageGb <= 0 ||
      !Number.isFinite(currentNeededStorageGb) || currentNeededStorageGb < 0 ||
      currentNeededStorageGb > currentStorageGb ||
      !['full', 'partial'].includes(cancellationType) ||
      (cancellationType === 'partial' && (
        !Number.isFinite(storageToCancelGb) ||
        storageToCancelGb <= 0 ||
        storageToCancelGb > currentStorageGb - currentNeededStorageGb
      ))
    ) {
      sendJson(res, 400, { ok: false, message: 'Enter valid account details, current storage values, cancellation type, and reason. Partial cancellation must leave enough storage for your current needs.' });
      return;
    }

    const issuedToken = issueUniqueRequestToken('cancellation');
    if (!issuedToken) {
      sendJson(res, 503, { ok: false, message: 'A unique confirmation token could not be generated. Please try again.' });
      return;
    }
    const { token, tokenHash } = issuedToken;

    const requestId = crypto.randomUUID();
    state.cancellationRequests.push({
      requestId,
      tokenHash,
      fullName,
      companyName,
      cloudProvider: String(body.cloudProvider || '').slice(0,120),
      country: String(body.country || '').slice(0,120),
      email,
      phone,
      reason,
      currentStorageGb,
      currentNeededStorageGb,
      cancellationType,
      storageToCancelGb,
      requestedCapacityAfterCancellationGb: cancellationType === 'full' ? 0 : currentStorageGb - storageToCancelGb,
      status: 'submitted',
      createdAt: new Date().toISOString()
    });
    saveState();
    const delivery=await requestEmail(email,'storage cancellation',requestId,token);
    sendJson(res, 201, {
      delivery,
      ok: true,
      message: 'Your cancellation request has been submitted.',
      requestId,
      cancellation: {
        cancellationType,
        currentStorageGb,
        currentNeededStorageGb,
        storageToCancelGb,
        requestedCapacityAfterCancellationGb: cancellationType === 'full' ? 0 : currentStorageGb - storageToCancelGb
      },
      token
    });
    return;
  }

  if (pathname === '/api/cloud-migrations') {
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST' });
      res.end();
      return;
    }

    let body;
    try {
      body = await getRequestBody(req);
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Unable to read the migration request.' });
      return;
    }

    const fullName = String(body.fullName || '').trim();
    const owner=getCustomerProfile(req);
    if(!owner) return sendJson(res,401,{ok:false,message:'Please sign in again.'});
    const email=owner.email;
    const phone = String(body.phone || '').trim();
    const country = String(body.country || '');
    const countryCode = String(body.countryCode || '');
    const sourceProvider = String(body.sourceProvider || '');
    const destinationProvider = String(body.destinationProvider || '');
    const currentStorageGb = Number(body.currentStorageGb);
    const migrationScope = String(body.migrationScope || '');
    const storageToMigrateGb = Number(body.storageToMigrateGb);
    const reason = String(body.reason || '').trim();
    const providers = ['AWS', 'Azure', 'GCP', 'Oracle', 'IBM', 'Alibaba', 'DigitalOcean', 'Linode', 'Vultr', 'Scaleway'];
    const phoneCountryCodes = {
      India: '+91',
      'United States': '+1',
      'United Kingdom': '+44',
      Australia: '+61',
      'United Arab Emirates': '+971',
      Singapore: '+65',
      Japan: '+81',
      Germany: '+49',
      France: '+33',
      Canada: '+1'
    };
    if (
      fullName.length < 2 || fullName.length > 120 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !/^[0-9]{10}$/.test(phone) ||
      phoneCountryCodes[country] !== countryCode ||
      !providers.includes(sourceProvider) ||
      !providers.includes(destinationProvider) ||
      sourceProvider === destinationProvider ||
      !Number.isFinite(currentStorageGb) || currentStorageGb <= 0 ||
      !['full', 'partial', 'custom'].includes(migrationScope) ||
      !Number.isFinite(storageToMigrateGb) || storageToMigrateGb <= 0 ||
      storageToMigrateGb > currentStorageGb ||
      (migrationScope === 'full' && storageToMigrateGb !== currentStorageGb) ||
      (migrationScope !== 'full' && storageToMigrateGb === currentStorageGb) ||
      reason.length < 3 || reason.length > 1000
    ) {
      sendJson(res, 400, { ok: false, message: 'Enter a valid name, email, country, 10-digit phone number, different source and destination providers, storage amounts, migration scope, and reason.' });
      return;
    }

    const issuedToken = issueUniqueRequestToken('migration');
    if (!issuedToken) {
      sendJson(res, 503, { ok: false, message: 'A unique migration token could not be generated. Please try again.' });
      return;
    }
    const { token, tokenHash } = issuedToken;
    const requestId = crypto.randomUUID();
    state.migrationRequests.push({
      requestId,
      tokenHash,
      fullName,
      email,
      country,
      countryCode,
      phone,
      sourceProvider,
      destinationProvider,
      currentStorageGb,
      migrationScope,
      tier: ['standard','infrequent','archive','premium'].includes(body.tier) ? body.tier : 'standard',
      storageToMigrateGb,
      reason,
      status: 'submitted',
      createdAt: new Date().toISOString()
    });
    try {
      saveState();
    } catch (error) {
      state.migrationRequests.pop();
      state.issuedCancellationTokenHashes = state.issuedCancellationTokenHashes.filter((hash) => hash !== tokenHash);
      console.error('Unable to save cloud migration request:', error);
      sendJson(res, 500, { ok: false, message: 'The migration request could not be saved. Please try again.' });
      return;
    }
    const delivery=await requestEmail(email,'cloud migration',requestId,token);
    sendJson(res, 201, { ok: true, message: 'Your cloud migration request has been submitted.', requestId, token, delivery });
    return;
  }

  if (pathname === '/api/subscriptions/select-plan') {
    const body = await getRequestBody(req).catch(() => ({}));
    const planId = body.planId || 'growth';
    const plan = state.plans.find((candidate) => candidate.id === planId) || state.plans[1];
    state.subscription = {
      ...state.subscription,
      planId: plan.id,
      planName: plan.name,
      monthlyCostUsd: plan.priceUsd,
      storageCapacityGb: plan.capacityGb,
      availableStorageGb: Math.max(plan.capacityGb - state.subscription.usedStorageGb, 0),
      status: 'active'
    };
    saveState();
    sendJson(res, 200, { ok: true, message: `Plan updated to ${plan.name}.`, plan, simulated: true });
    return;
  }

  if (pathname === '/api/subscriptions/cancel-request') {
    const userId = getUserId(req);
    if (userId !== state.user.id) {
      sendJson(res, 403, { ok: false, message: 'Unauthorized request.' });
      return;
    }

    const issuedToken = issueUniqueRequestToken('cancellation');
    if (!issuedToken) {
      sendJson(res, 503, { ok: false, message: 'A unique verification code could not be generated. Please try again.' });
      return;
    }
    const { token: code, tokenHash } = issuedToken;
    const hashedCode = crypto.createHash('sha256').update(`${state.user.email}:${code}`).digest('hex');
    const requestId = crypto.randomUUID();
    const expiresAt = Date.now() + VERIFICATION_CODE_TTL_MS;

    state.verification = {
      userId: state.user.id,
      requestId,
      codeHash: hashedCode,
      tokenHash,
      expiresAt,
      attemptsRemaining: 3,
      used: false,
      issuedAt: new Date().toISOString()
    };
    saveState();

    const delivery = { simulated: true, sent:false, message:'Legacy demo subscription: code shown on screen, no email sent.' };

    sendJson(res, 200, {
      ok: true,
      message: 'A secure six-digit cancellation code has been generated.',
      delivery,
      requestId,
      expiresAt,
      validForMs: VERIFICATION_CODE_TTL_MS,
      ...(delivery.simulated ? { demoCode: code } : {}),
      simulated: true
    });
    return;
  }

  if (pathname === '/api/subscriptions/cancel-confirm') {
    const body = await getRequestBody(req).catch(() => ({}));
    const userId = getUserId(req);
    const submittedCode = String(body.code || '').trim();
    const verification = state.verification;

    if (userId !== state.user.id || !verification || !verification.requestId) {
      sendJson(res, 403, { ok: false, message: 'No active cancellation verification request was found.' });
      return;
    }

    if (verification.userId !== userId) {
      sendJson(res, 403, { ok: false, message: 'Verification is associated with a different user profile.' });
      return;
    }

    if (verification.used) {
      sendJson(res, 409, { ok: false, message: 'This cancellation code has already been used.' });
      return;
    }

    if (Date.now() > verification.expiresAt) {
      sendJson(res, 410, { ok: false, message: 'The verification code expired before cancellation was confirmed.' });
      return;
    }

    if (verification.attemptsRemaining <= 0) {
      sendJson(res, 429, { ok: false, message: 'Too many invalid attempts. Request a new verification code.' });
      return;
    }

    const expectedHash = crypto.createHash('sha256').update(`${state.user.email}:${submittedCode}`).digest('hex');
    const expectedBuffer = Buffer.from(verification.codeHash || '', 'hex');
    const candidateBuffer = Buffer.from(expectedHash, 'hex');
    const valid = verification.codeHash && expectedBuffer.length === candidateBuffer.length && crypto.timingSafeEqual(expectedBuffer, candidateBuffer);

    if (!valid) {
      verification.attemptsRemaining -= 1;
      saveState();
      sendJson(res, 401, {
        ok: false,
        message: 'Invalid verification code.',
        remainingAttempts: verification.attemptsRemaining
      });
      return;
    }

    verification.used = true;
    state.subscription.status = 'cancelled';
    state.subscription.planName = 'Cancelled';
    saveState();
    sendJson(res, 200, {
      ok: true,
      message: 'Subscription cancellation has been confirmed by the backend and completed successfully.',
      simulated: true
    });
    return;
  }

  if (pathname === '/api/search') {
    const query = String(parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
    const type = String(parsedUrl.searchParams.get('type') || '').trim().toLowerCase();
    const sort = String(parsedUrl.searchParams.get('sort') || 'name').trim().toLowerCase();
    const page = Number(parsedUrl.searchParams.get('page') || 1);
    const pageSize = Number(parsedUrl.searchParams.get('pageSize') || 5);

    const candidates = [
      ...state.files.map((file) => ({ ...file, kind: 'file' })),
      ...state.reports.map((report) => ({ ...report, kind: 'report' }))
    ].filter((entry) => {
      const matchesQuery = !query || [entry.name, entry.type, entry.kind].join(' ').toLowerCase().includes(query);
      const matchesType = !type || entry.type === type || entry.kind === type;
      return matchesQuery && matchesType;
    });

    candidates.sort((a, b) => {
      if (sort === 'date') return new Date(b.uploadedAt || b.createdAt) - new Date(a.uploadedAt || a.createdAt);
      return String(a.name).localeCompare(String(b.name));
    });

    const totalPages = Math.max(1, Math.ceil(candidates.length / pageSize));
    const pageNumber = Math.min(page, totalPages);
    const start = (pageNumber - 1) * pageSize;
    const items = candidates.slice(start, start + pageSize);

    sendJson(res, 200, {
      ok: true,
      data: {
        total: candidates.length,
        page: pageNumber,
        pageSize,
        totalPages,
        message: items.length ? 'Results found.' : 'No results found for the selected criteria.',
        items,
        simulated: true
      }
    });
    return;
  }

  if (pathname === '/api/reports/generate') {
    const summary = createReportSummary();
    const generatedReport = {
      id: `report-${Date.now()}`,
      title: 'CloudWise AI summary report',
      createdAt: new Date().toISOString(),
      report: summary,
      simulated: true,
      status: 'ready'
    };
    state.reports.unshift(generatedReport);
    saveState();
    sendJson(res, 200, { ok: true, data: generatedReport });
    return;
  }

  if (pathname === '/api/reports/email') {
    const body = await getRequestBody(req).catch(() => ({}));
    const { reportId } = body;
    const subject = reportId ? `CloudWise report ${reportId}` : 'CloudWise report';
    const outcome = {sent:false, simulated:true, message:'Legacy demo report email disabled: no verified recipient.'};
    sendJson(res, 200, {
      ok: true,
      message: outcome.message,
      delivery: outcome,
      simulated: true
    });
    return;
  }

  if (pathname === '/api/chatbot') {
    const body = await getRequestBody(req).catch(() => ({}));
    const message = String(body.message || '').trim();
    if (!message) {
      sendJson(res, 400, { ok: false, message: 'Please provide a question for the chatbot.' });
      return;
    }

    const reply = await generateAiReply(message);
    state.chatHistory.push({ role: 'user', message });
    state.chatHistory.push({ role: 'assistant', message: reply });
    saveState();
    sendJson(res, 200, {
      ok: true,
      data: {
        message: reply,
        simulated: true,
        providerConfigured: Boolean(process.env.GROQ_API_KEY),
        configurationNotes: ENV.AI_PROVIDER === 'none' || !ENV.OPENAI_API_KEY
          ? 'No AI provider is configured. Set OPENAI_API_KEY and AI_PROVIDER=openai to enable live model responses.'
          : 'AI provider is configured.'
      }
    });
    return;
  }

  routeStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`CloudWise AI demo server running on http://localhost:${PORT}`);
  console.log('Admin sign-in configured:', Boolean(adminAccessKey));
  console.log('AI provider configured:', Boolean(process.env.GROQ_API_KEY));
  console.log('Email delivery configured:', emailConfigured());
});
