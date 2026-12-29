const http = require('http');

const PORT = process.env.PORT || 3000;
const ticketsByCaseId = new Map();
let counter = 1001;

function sendJson(res, statusCode, body) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body, null, 2));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', (chunk) => {
            data += chunk;
        });
        req.on('end', () => resolve(data));
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
        return sendJson(res, 200, { status: 'ok', ticketCount: ticketsByCaseId.size });
    }

    if (req.method === 'GET' && req.url === '/tickets') {
        return sendJson(res, 200, { tickets: Array.from(ticketsByCaseId.values()) });
    }

    if (req.method === 'POST' && req.url === '/escalate') {
        try {
            const raw = await readBody(req);
            const payload = JSON.parse(raw || '{}');

            if (!payload.caseId) {
                return sendJson(res, 400, { error: 'caseId is required' });
            }

            if (ticketsByCaseId.has(payload.caseId)) {
                const existing = ticketsByCaseId.get(payload.caseId);
                console.log('[ESCALATE - EXISTING]', JSON.stringify(existing));
                return sendJson(res, 200, existing);
            }

            const ticket = {
                externalTicketId: `EXT-${counter++}`,
                caseId: payload.caseId,
                caseNumber: payload.caseNumber || null,
                subject: payload.subject || null,
                priority: payload.priority || null,
                reason: payload.reason || null,
                receivedAt: new Date().toISOString()
            };

            ticketsByCaseId.set(payload.caseId, ticket);
            console.log('[ESCALATE - CREATED]', JSON.stringify(ticket));
            return sendJson(res, 200, ticket);
        } catch (err) {
            return sendJson(res, 400, { error: 'Invalid JSON body' });
        }
    }

    return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
    console.log(`Mock Escalation API running on http://localhost:${PORT}`);
    console.log('Endpoints: POST /escalate | GET /tickets | GET /health');
});
