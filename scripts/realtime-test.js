const { io } = require('socket.io-client');

const BASE = 'http://localhost:5000/api';

async function post(path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}

async function main() {
  const suffix = Math.floor(Math.random() * 1000000);
  const ownerEmail = `rtowner${suffix}@e2e.com`;
  const memberEmail = `rtmember${suffix}@e2e.com`;

  const ownerReg = await post('/auth/register', { name: 'RTOwner', email: ownerEmail, password: 'password123' });
  const ownerToken = ownerReg.body.data.token;

  const memberReg = await post('/auth/register', { name: 'RTMember', email: memberEmail, password: 'password123' });
  const memberToken = memberReg.body.data.token;
  const memberId = memberReg.body.data.user._id;

  const teamRes = await post('/teams', { name: 'RT Team' }, ownerToken);
  const teamId = teamRes.body.data.team._id;

  await post(`/teams/${teamId}/members`, { userId: memberId }, ownerToken);

  const taskRes = await post(`/teams/${teamId}/tasks`, { title: 'Realtime test task' }, ownerToken);
  const taskId = taskRes.body.data.task._id;

  const socket = io('http://localhost:5000', { auth: { token: memberToken } });

  const eventPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for task:assigned event')), 5000);
    socket.on('task:assigned', (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
    socket.on('connect_error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`Socket connect error: ${err.message}`));
    });
  });

  socket.on('connect', async () => {
    console.log('Socket connected as member. Assigning task via HTTP API...');
    await fetch(`${BASE}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ assignee: memberId }),
    });
  });

  try {
    const payload = await eventPromise;
    console.log(`PASS: received "task:assigned" WebSocket event for task "${payload.task.title}"`);
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
    process.exitCode = 1;
  } finally {
    socket.disconnect();
    await fetch(`${BASE}/tasks/${taskId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${ownerToken}` } });
    process.exit();
  }
}

main().catch((err) => {
  console.error('FAIL: unexpected error', err);
  process.exit(1);
});
