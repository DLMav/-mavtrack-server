const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory database (resets on restart, but works for demo)
let db = { licenses: [], activations: [] };

// Try to load from file if exists
const DB_FILE = './licenses.json';
try {
    if (fs.existsSync(DB_FILE)) {
        db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    }
} catch (e) { }

function saveDB() {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    } catch (e) { }
}

// Helper functions
function findLicense(key, value) {
    return db.licenses.find(l => l[key] === value);
}

function findActivationByKey(license_key) {
    return db.activations.find(a => a.license_key === license_key);
}

function generateLicenseKey() {
    const segments = [];
    for (let i = 0; i < 4; i++) {
        segments.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return `SWAN-${segments.join('-')}`;
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============ HTML TEMPLATES ============

const layoutStart = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MavTrack</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Inter', sans-serif; background: #0a0a0f; color: #fff; min-height: 100vh; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .btn { display: inline-flex; align-items: center; gap: 8px; padding: 14px 28px; border-radius: 10px; font-size: 16px; font-weight: 600; cursor: pointer; border: none; text-decoration: none; transition: all 0.3s; }
        .btn-primary { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(99, 102, 241, 0.4); }
        .btn-secondary { background: #1e1e2e; color: white; border: 1px solid #333; }
        .card { background: #12121a; border: 1px solid #222; border-radius: 16px; padding: 32px; }
        h1 { font-size: 48px; font-weight: 800; margin-bottom: 16px; }
        h1 span { background: linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .text-muted { color: #888; }
        .text-center { text-align: center; }
        .mt-4 { margin-top: 24px; }
        .mb-4 { margin-bottom: 24px; }
        .badge { display: inline-block; padding: 6px 14px; background: rgba(99, 102, 241, 0.2); border: 1px solid rgba(99, 102, 241, 0.4); border-radius: 50px; font-size: 13px; color: #a5b4fc; }
        input { width: 100%; padding: 14px; background: #1e1e2e; border: 1px solid #333; border-radius: 10px; color: white; font-size: 16px; margin-bottom: 16px; }
        input:focus { outline: none; border-color: #6366f1; }
        .license-box { background: #1e1e2e; border: 1px solid #333; border-radius: 10px; padding: 20px; text-align: center; }
        .license-key { font-family: monospace; font-size: 18px; color: #10b981; word-break: break-all; }
        .hero { padding: 80px 0; text-align: center; }
        .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-top: 60px; }
        .feature { background: #12121a; border: 1px solid #222; border-radius: 12px; padding: 24px; }
        .feature-icon { font-size: 32px; margin-bottom: 12px; }
        .modal { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); align-items: center; justify-content: center; z-index: 1000; }
        .modal.active { display: flex; }
        .modal-content { background: #12121a; border-radius: 16px; padding: 32px; max-width: 420px; width: 90%; }
        .success-icon { width: 80px; height: 80px; background: rgba(16, 185, 129, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 40px; margin: 0 auto 24px; }
        .demo-badge { position: fixed; bottom: 20px; right: 20px; background: #f59e0b; color: black; padding: 10px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; }
    </style>
</head>
<body>`;

const layoutEnd = `</body></html>`;

// Landing Page
const indexPage = `${layoutStart}
<div class="container">
    <div class="hero">
        <div class="badge mb-4">🚀 Lead Intelligence Platform</div>
        <h1>Turn Anonymous Visitors<br>Into <span>Qualified Leads</span></h1>
        <p class="text-muted" style="font-size: 18px; max-width: 600px; margin: 0 auto 32px;">
            Identify, enrich, and score your website visitors automatically. 
            Know who's browsing your site and reach out with personalized messages.
        </p>
        <div style="display: flex; gap: 16px; justify-content: center;">
            <button class="btn btn-primary" onclick="handleBuy()">⚡ Get Started - $99/year</button>
            <button class="btn btn-secondary" onclick="openModal()">Try Demo First</button>
        </div>
        
        <div class="features">
            <div class="feature">
                <div class="feature-icon">👁️</div>
                <h3>Visitor Identification</h3>
                <p class="text-muted">Identify companies from IP addresses</p>
            </div>
            <div class="feature">
                <div class="feature-icon">🏢</div>
                <h3>Company Enrichment</h3>
                <p class="text-muted">Get company data from Apollo.io</p>
            </div>
            <div class="feature">
                <div class="feature-icon">👤</div>
                <h3>Contact Discovery</h3>
                <p class="text-muted">Find decision-maker emails via Hunter.io</p>
            </div>
            <div class="feature">
                <div class="feature-icon">🤖</div>
                <h3>AI Lead Scoring</h3>
                <p class="text-muted">GPT-powered scoring & email generation</p>
            </div>
        </div>
    </div>
</div>

<div class="modal" id="demoModal">
    <div class="modal-content">
        <h2 style="margin-bottom: 8px;">Get Demo License</h2>
        <p class="text-muted mb-4">Enter your email to get a free license key</p>
        <input type="email" id="demoEmail" placeholder="Enter your email">
        <button class="btn btn-primary" style="width: 100%;" onclick="getDemoLicense()">Get Free License Key</button>
    </div>
</div>

<div class="modal" id="licenseModal">
    <div class="modal-content text-center">
        <div class="success-icon">🎉</div>
        <h2 style="margin-bottom: 8px;">Your License Key</h2>
        <p class="text-muted mb-4">Save this key to activate the plugin</p>
        <div class="license-box mb-4">
            <div class="license-key" id="licenseDisplay"></div>
        </div>
        <button class="btn btn-primary" style="width: 100%;" onclick="goToDownload()">Download Plugin</button>
    </div>
</div>

<div class="demo-badge">⚠️ Demo Mode</div>

<script>
let currentLicense = '';

function openModal() {
    document.getElementById('demoModal').classList.add('active');
}

function closeModal() {
    document.getElementById('demoModal').classList.remove('active');
}

async function getDemoLicense() {
    const email = document.getElementById('demoEmail').value;
    if (!email) { alert('Please enter email'); return; }
    
    const res = await fetch('/api/demo-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    });
    const data = await res.json();
    
    if (data.success) {
        currentLicense = data.license_key;
        document.getElementById('licenseDisplay').textContent = data.license_key;
        document.getElementById('demoModal').classList.remove('active');
        document.getElementById('licenseModal').classList.add('active');
    } else {
        alert('Error: ' + data.error);
    }
}

async function handleBuy() {
    // Demo mode - just generate license
    const res = await fetch('/api/demo-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'buyer@demo.com' })
    });
    const data = await res.json();
    if (data.success) {
        window.location.href = '/download?key=' + data.license_key;
    }
}

function goToDownload() {
    window.location.href = '/download?key=' + currentLicense;
}

document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('active'); });
});
</script>
${layoutEnd}`;

// Download Page
function downloadPage(license) {
    return `${layoutStart}
<div class="container" style="padding-top: 60px;">
    <div class="text-center mb-4">
        <h1 style="font-size: 36px;">Download Your Plugin</h1>
        <p class="text-muted">Follow the steps below to get started</p>
    </div>
    
    <div class="card mb-4" style="background: linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1)); border-color: rgba(99, 102, 241, 0.3);">
        <div style="display: flex; align-items: center; gap: 16px;">
            <span style="font-size: 32px;">🔑</span>
            <div>
                <div class="text-muted" style="font-size: 13px;">Your License Key</div>
                <div class="license-key">${license.license_key}</div>
            </div>
        </div>
    </div>
    
    <div class="card mb-4">
        <h3 style="margin-bottom: 16px;">📦 WordPress Plugin</h3>
        <p class="text-muted mb-4">Download and install in your WordPress site</p>
        <p class="text-muted" style="font-size: 14px; background: #1e1e2e; padding: 16px; border-radius: 8px;">
            ⚠️ Plugin ZIP is not included in this demo. Use the plugin from the original download.
        </p>
    </div>
    
    <div class="card">
        <h3 style="margin-bottom: 16px;">📋 Installation Steps</h3>
        <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="display: flex; gap: 16px; align-items: flex-start;">
                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; flex-shrink: 0;">1</div>
                <div>
                    <strong>Upload Plugin</strong>
                    <p class="text-muted" style="font-size: 14px;">WordPress Admin → Plugins → Add New → Upload Plugin</p>
                </div>
            </div>
            <div style="display: flex; gap: 16px; align-items: flex-start;">
                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; flex-shrink: 0;">2</div>
                <div>
                    <strong>Activate Plugin</strong>
                    <p class="text-muted" style="font-size: 14px;">Click "Activate" after installation</p>
                </div>
            </div>
            <div style="display: flex; gap: 16px; align-items: flex-start;">
                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; flex-shrink: 0;">3</div>
                <div>
                    <strong>Enter License Key</strong>
                    <p class="text-muted" style="font-size: 14px;">MavTrack → Settings → Paste your license key</p>
                </div>
            </div>
            <div style="display: flex; gap: 16px; align-items: flex-start;">
                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; flex-shrink: 0;">4</div>
                <div>
                    <strong>Add API Keys</strong>
                    <p class="text-muted" style="font-size: 14px;">Add IPInfo, Apollo, Hunter, and OpenAI keys</p>
                </div>
            </div>
        </div>
    </div>
</div>
${layoutEnd}`;
}

// Success Page
function successPage(license) {
    return `${layoutStart}
<div class="container" style="padding-top: 100px; max-width: 500px;">
    <div class="card text-center">
        <div class="success-icon">✓</div>
        <h2 style="margin-bottom: 8px;">Payment Successful!</h2>
        <p class="text-muted mb-4">Your license is ready</p>
        ${license ? `
        <div class="license-box mb-4">
            <div style="font-size: 12px; color: #888; margin-bottom: 8px;">LICENSE KEY</div>
            <div class="license-key">${license.license_key}</div>
        </div>
        <a href="/download?key=${license.license_key}" class="btn btn-primary" style="width: 100%;">Download Plugin</a>
        ` : '<p>License not found</p>'}
    </div>
</div>
${layoutEnd}`;
}

// Cancel Page
const cancelPage = `${layoutStart}
<div class="container" style="padding-top: 100px; max-width: 500px;">
    <div class="card text-center">
        <div style="font-size: 64px; margin-bottom: 24px;">😕</div>
        <h2 style="margin-bottom: 8px;">Payment Cancelled</h2>
        <p class="text-muted mb-4">No worries! You can try again when ready.</p>
        <a href="/" class="btn btn-primary">Back to Home</a>
    </div>
</div>
${layoutEnd}`;

// ============ ROUTES ============

app.get('/', (req, res) => {
    res.send(indexPage);
});

app.get('/download', (req, res) => {
    const key = req.query.key;
    const license = findLicense('license_key', key);
    if (!license) return res.redirect('/');
    res.send(downloadPage(license));
});

app.get('/success', (req, res) => {
    const sessionId = req.query.session_id;
    const license = findLicense('stripe_session_id', sessionId);
    res.send(successPage(license));
});

app.get('/cancel', (req, res) => {
    res.send(cancelPage);
});

// ============ API ROUTES ============

app.post('/api/demo-license', (req, res) => {
    const { email } = req.body;
    if (!email) return res.json({ success: false, error: 'Email required' });
    
    const licenseKey = generateLicenseKey();
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    
    const license = {
        id: db.licenses.length + 1,
        license_key: licenseKey,
        email,
        domain: null,
        plan: 'pro',
        status: 'active',
        stripe_session_id: null,
        created_at: new Date().toISOString(),
        activated_at: null,
        expires_at: expiresAt.toISOString()
    };
    
    db.licenses.push(license);
    saveDB();
    
    res.json({ success: true, license_key: licenseKey, email, expires_at: license.expires_at });
});

app.post('/api/validate-license', (req, res) => {
    const { license_key, domain } = req.body;
    
    if (!license_key) return res.json({ valid: false, error: 'License key is required' });
    
    const license = findLicense('license_key', license_key);
    if (!license) return res.json({ valid: false, error: 'Invalid license key' });
    if (license.status !== 'active') return res.json({ valid: false, error: 'License is not active' });
    if (license.expires_at && new Date(license.expires_at) < new Date()) {
        return res.json({ valid: false, error: 'License has expired' });
    }
    
    // Handle domain activation
    if (domain) {
        const existingActivation = db.activations.find(a => a.license_key === license_key && a.domain === domain);
        if (!existingActivation) {
            const otherActivation = findActivationByKey(license_key);
            if (otherActivation) {
                return res.json({ valid: false, error: `License already activated on ${otherActivation.domain}` });
            }
            db.activations.push({
                id: db.activations.length + 1,
                license_key,
                domain,
                activated_at: new Date().toISOString()
            });
            license.domain = domain;
            license.activated_at = new Date().toISOString();
            saveDB();
        }
    }
    
    res.json({
        valid: true,
        plan: license.plan,
        email: license.email,
        expires_at: license.expires_at,
        features: { max_pages: -1, max_leads: -1, ai_scoring: true, email_generation: true }
    });
});

app.post('/api/deactivate-license', (req, res) => {
    const { license_key, domain } = req.body;
    db.activations = db.activations.filter(a => !(a.license_key === license_key && a.domain === domain));
    const license = findLicense('license_key', license_key);
    if (license) { license.domain = null; license.activated_at = null; }
    saveDB();
    res.json({ success: true });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 MavTrack running on port ${PORT}`);
});
