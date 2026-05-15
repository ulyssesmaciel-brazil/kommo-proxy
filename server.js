const express = require('express');
const https = require('https');
const http = require('http');
const url = require('url');

const app = express();
const PORT = process.env.PORT || 3000;
const KOMMO_BASE = 'https://ubmaciel.kommo.com';

// Parse body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Kommo Proxy rodando!' });
});

// Proxy todas as requisicoes /api/v4/*
app.all('/api/*', (req, res) => {
  const targetUrl = KOMMO_BASE + req.url;
  const parsedUrl = url.parse(targetUrl);

  const options = {
    hostname: parsedUrl.hostname,
    port: 443,
    path: parsedUrl.path,
    method: req.method,
    headers: {
      ...req.headers,
      host: parsedUrl.hostname,
    }
  };

  // Remover headers que causam problema
  delete options.headers['content-length'];

  console.log(`[PROXY] ${req.method} ${targetUrl}`);

  const proxyReq = https.request(options, (proxyRes) => {
    res.status(proxyRes.statusCode);
    
    // Copiar headers da resposta
    Object.keys(proxyRes.headers).forEach(key => {
      res.setHeader(key, proxyRes.headers[key]);
    });

    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error('[PROXY ERROR]', err.message);
    res.status(500).json({ error: err.message });
  });

  // Se tem body, envia
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    const body = JSON.stringify(req.body);
    proxyReq.setHeader('Content-Type', 'application/json');
    proxyReq.setHeader('Content-Length', Buffer.byteLength(body));
    proxyReq.write(body);
  }

  proxyReq.end();
});

app.listen(PORT, () => {
  console.log(`Kommo Proxy rodando na porta ${PORT}`);
});
