const http = require('http');
const https = require('https');

function fetch(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const u = new URL(url);
    const request = lib.request(u, { method: opts.method || 'GET', headers: opts.headers || {} }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        res.body = data;
        try {
          res.json = () => Promise.resolve(JSON.parse(data || '{}'));
        } catch (e) {
          res.json = () => Promise.resolve({});
        }
        resolve(res);
      });
    });
    request.on('error', reject);
    if (opts.body) request.write(opts.body);
    request.end();
  });
}

(async () => {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ibrahimkamal198@gmail.com', password: 'Ksql#28607188' })
    });
    const loginData = await loginRes.json();
    console.log('LOGIN STATUS', loginRes.statusCode);
    console.log('LOGIN BODY', loginData);

    if (!loginData.token) {
      console.error('Login failed, no token returned');
      process.exit(1);
    }

    const token = loginData.token;
    const adminRes = await fetch('http://localhost:5000/api/admin/applications', {
      headers: { Authorization: 'Bearer ' + token }
    });
    const adminData = await adminRes.json();
    console.log('ADMIN CALL STATUS', adminRes.statusCode);
    console.log('ADMIN BODY', JSON.stringify(adminData, null, 2));
  } catch (err) {
    console.error('Error during test calls:', err.message || err);
    process.exit(1);
  }
})();
