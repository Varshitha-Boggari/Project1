import http from 'http';

function testRequest() {
  const postData = JSON.stringify({
    email: 'test-agent@example.com',
    password: 'Password123!',
    username: 'testagent'
  });

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/otp/signup/send',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      console.log('Status code:', res.statusCode);
      console.log('Body:', data);
    });
  });

  req.on('error', (e) => {
    console.error('Problem with request:', e.message);
  });

  req.write(postData);
  req.end();
}

testRequest();
