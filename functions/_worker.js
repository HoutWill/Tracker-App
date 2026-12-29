/**
 * Cloudflare Worker & Pages Service: _worker.js
 * Best Practices User Database System with Numeric Auto-Increment pkid (1, 2, 3...)
 * Includes SPA routing fallback to guarantee dist/index.html delivery.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-guest-id, x-pkid',
  'Content-Type': 'application/json',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PEPPER = 'PITRACK_PEPPER_2026';

/**
 * Hash password securely using Web Crypto API SHA-256 + Pepper
 */
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + PEPPER);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Get next auto-increment numeric pkid (1, 2, 3...) from KV counter
 */
async function getNextPkid(env) {
  if (!env?.TRACKER_DB) return Date.now();
  try {
    const rawCount = await env.TRACKER_DB.get('sys:user_counter');
    const current = rawCount ? parseInt(rawCount, 10) : 0;
    const next = current + 1;
    await env.TRACKER_DB.put('sys:user_counter', next.toString());
    return next;
  } catch (e) {
    return Date.now();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // 1. CORS Preflight Handling
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS, status: 204 });
    }

    // 2. User Registration Handler: /api/auth/register
    if (pathname === '/api/auth/register') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: CORS_HEADERS });
      }

      try {
        const body = await request.json();
        const cleanEmail = (body.email || '').trim().toLowerCase();
        const password = body.password || '';
        const name = (body.name || '').trim() || cleanEmail.split('@')[0];

        if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
          return new Response(JSON.stringify({ error: 'Please enter a valid email address' }), { status: 400, headers: CORS_HEADERS });
        }

        if (!password || password.length < 6) {
          return new Response(JSON.stringify({ error: 'Password must be at least 6 characters' }), { status: 400, headers: CORS_HEADERS });
        }

        let existing = null;
        if (env?.TRACKER_DB) {
          existing = await env.TRACKER_DB.get(`user:${cleanEmail}`);
          if (existing) {
            return new Response(JSON.stringify({ error: 'Account already exists. Please log in.' }), { status: 400, headers: CORS_HEADERS });
          }
        }

        // Auto-increment numeric pkid (e.g., 1, 2, 3...)
        const pkid = await getNextPkid(env);
        const passwordHash = await hashPassword(password);
        const now = Date.now();

        const userRecord = {
          pkid,
          accountId: pkid.toString(),
          email: cleanEmail,
          passwordHash,
          name,
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };

        if (env?.TRACKER_DB) {
          await env.TRACKER_DB.put(`user:${cleanEmail}`, JSON.stringify(userRecord));
          await env.TRACKER_DB.put(`user_id:${pkid}`, cleanEmail);
        }

        return new Response(
          JSON.stringify({
            success: true,
            user: { pkid, accountId: pkid.toString(), email: cleanEmail, name, createdAt: now },
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      } catch (e) {
        return new Response(JSON.stringify({ error: 'Registration failed: ' + e.message }), { status: 500, headers: CORS_HEADERS });
      }
    }

    // 3. User Login Handler: /api/auth/login
    if (pathname === '/api/auth/login') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: CORS_HEADERS });
      }

      try {
        const body = await request.json();
        const cleanEmail = (body.email || '').trim().toLowerCase();
        const password = body.password || '';

        if (!cleanEmail || !password) {
          return new Response(JSON.stringify({ error: 'Email and password are required' }), { status: 400, headers: CORS_HEADERS });
        }

        if (env?.TRACKER_DB) {
          const userRaw = await env.TRACKER_DB.get(`user:${cleanEmail}`);
          if (!userRaw) {
            return new Response(JSON.stringify({ error: 'Account not found. Please click Sign Up below.' }), { status: 401, headers: CORS_HEADERS });
          }

          const userRecord = JSON.parse(userRaw);
          const inputHash = await hashPassword(password);

          const isValidPassword = userRecord.passwordHash
            ? userRecord.passwordHash === inputHash
            : userRecord.password === password;

          if (!isValidPassword) {
            return new Response(JSON.stringify({ error: 'Invalid email or password' }), { status: 401, headers: CORS_HEADERS });
          }

          userRecord.lastLoginAt = Date.now();
          await env.TRACKER_DB.put(`user:${cleanEmail}`, JSON.stringify(userRecord));

          const activePkid = userRecord.pkid || userRecord.accountId || 1;
          return new Response(
            JSON.stringify({
              success: true,
              user: {
                pkid: activePkid,
                accountId: activePkid.toString(),
                email: userRecord.email,
                name: userRecord.name,
              },
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        // Seamless fallback session if KV binding is pending setup in Cloudflare
        const fallbackPkid = 1;
        return new Response(
          JSON.stringify({
            success: true,
            user: {
              pkid: fallbackPkid,
              accountId: fallbackPkid.toString(),
              email: cleanEmail,
              name: cleanEmail.split('@')[0] || 'User',
            },
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      } catch (e) {
        return new Response(JSON.stringify({ error: 'Login failed: ' + e.message }), { status: 500, headers: CORS_HEADERS });
      }
    }

    // 4. Data Backup & Sync Handler: /api/sync
    if (pathname === '/api/sync') {
      if (request.method === 'GET') {
        const pkid = url.searchParams.get('pkid') || url.searchParams.get('accountId') || '';
        if (!pkid) {
          return new Response(JSON.stringify({ error: 'pkid parameter is required' }), { status: 400, headers: CORS_HEADERS });
        }

        if (env?.TRACKER_DB) {
          const dataRaw = await env.TRACKER_DB.get(`sync:${pkid}`);
          if (dataRaw) {
            return new Response(dataRaw, { status: 200, headers: CORS_HEADERS });
          }
        }

        return new Response(
          JSON.stringify({ expenses: [], reminders: [], trips: [], targets: null, goals: null, cycleHistory: [] }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (request.method === 'POST') {
        const body = await request.json();
        const pkid = body.pkid || body.accountId;

        if (!pkid) {
          return new Response(JSON.stringify({ error: 'pkid parameter is required' }), { status: 400, headers: CORS_HEADERS });
        }

        let mergedExpenses = body.expenses || [];
        let mergedReminders = body.reminders || [];
        let mergedTrips = body.trips || [];
        let mergedTargets = body.targets || null;
        let mergedGoals = body.goals || null;
        let mergedCycleHistory = body.cycleHistory || [];

        if (env?.TRACKER_DB) {
          const existingRaw = await env.TRACKER_DB.get(`sync:${pkid}`);
          if (existingRaw) {
            try {
              const existingData = JSON.parse(existingRaw);
              if ((!mergedExpenses || mergedExpenses.length === 0) && existingData.expenses) {
                mergedExpenses = existingData.expenses;
              }
              if ((!mergedReminders || mergedReminders.length === 0) && existingData.reminders) {
                mergedReminders = existingData.reminders;
              }
              if ((!mergedTrips || mergedTrips.length === 0) && existingData.trips) {
                mergedTrips = existingData.trips;
              }
              if (!mergedTargets && existingData.targets) mergedTargets = existingData.targets;
              if (!mergedGoals && existingData.goals) mergedGoals = existingData.goals;
              if ((!mergedCycleHistory || mergedCycleHistory.length === 0) && existingData.cycleHistory) {
                mergedCycleHistory = existingData.cycleHistory;
              }
            } catch (e) {}
          }

          const dataToStore = {
            pkid,
            expenses: mergedExpenses,
            reminders: mergedReminders,
            trips: mergedTrips,
            targets: mergedTargets,
            goals: mergedGoals,
            cycleHistory: mergedCycleHistory,
            updatedAt: Date.now(),
          };

          await env.TRACKER_DB.put(`sync:${pkid}`, JSON.stringify(dataToStore));
        }

        return new Response(
          JSON.stringify({ success: true, timestamp: Date.now() }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: CORS_HEADERS });
    }

    // 4b. Shared Folders API Parity: /api/folders/*
    if (pathname === '/api/folders/share' && request.method === 'POST') {
      try {
        const body = await request.json();
        const folder = body?.folder;
        const incomingExpenses = Array.isArray(body?.expenses) ? body.expenses : [];
        if (!folder || !folder.name) {
          return new Response(JSON.stringify({ error: 'Folder required' }), { status: 400, headers: CORS_HEADERS });
        }

        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const makeCode = () => Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        const requestedCode = typeof folder.inviteCode === 'string'
          ? folder.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
          : '';
        const existingRaw = requestedCode && env?.TRACKER_DB ? await env.TRACKER_DB.get(`folder:${requestedCode}`) : null;
        const code = existingRaw ? requestedCode : makeCode();
        const prev = existingRaw ? JSON.parse(existingRaw) : { expenses: [], members: [] };

        const mergedMembers = Array.from(new Set([...(prev.members || []), ...(folder.members || [])].filter(Boolean)));
        const existingIds = new Set((prev.expenses || []).map((e) => e.id));
        const mergedExpenses = [
          ...(prev.expenses || []),
          ...incomingExpenses.filter((e) => e && !existingIds.has(e.id)),
        ].slice(0, 1000);

        const record = {
          code,
          id: folder.id,
          name: String(folder.name).slice(0, 60),
          category: folder.category || 'Travel',
          type: folder.type === 'SAVING' ? 'SAVING' : 'EXPENSE',
          color: typeof folder.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(folder.color) ? folder.color : '#4A99E9',
          budget: Number(folder.budget) || 0,
          currency: folder.currency === 'KHR' ? 'KHR' : 'USD',
          startDate: folder.startDate || '',
          endDate: folder.endDate || '',
          members: mergedMembers,
          expenses: mergedExpenses,
          updatedAt: Date.now(),
        };

        if (env?.TRACKER_DB) {
          await env.TRACKER_DB.put(`folder:${code}`, JSON.stringify(record));
        }

        return new Response(JSON.stringify(record), { status: 200, headers: CORS_HEADERS });
      } catch (e) {
        return new Response(JSON.stringify({ error: 'Failed to share folder' }), { status: 500, headers: CORS_HEADERS });
      }
    }

    const folderExpenseDeleteMatch = pathname.match(/^\/api\/folders\/([A-Za-z0-9]+)\/expenses\/([^/]+)$/);
    if (folderExpenseDeleteMatch && request.method === 'DELETE') {
      const code = folderExpenseDeleteMatch[1].toUpperCase();
      const expId = decodeURIComponent(folderExpenseDeleteMatch[2]);
      if (!env?.TRACKER_DB) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      const raw = await env.TRACKER_DB.get(`folder:${code}`);
      if (!raw) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      const record = JSON.parse(raw);
      record.expenses = (record.expenses || []).filter((e) => e.id !== expId);
      record.updatedAt = Date.now();
      await env.TRACKER_DB.put(`folder:${code}`, JSON.stringify(record));
      return new Response(JSON.stringify(record), { status: 200, headers: CORS_HEADERS });
    }

    const folderSubMatch = pathname.match(/^\/api\/folders\/([A-Za-z0-9]+)\/(join|expenses)$/);
    if (folderSubMatch && request.method === 'POST') {
      const code = folderSubMatch[1].toUpperCase();
      const action = folderSubMatch[2];
      if (!env?.TRACKER_DB) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      const raw = await env.TRACKER_DB.get(`folder:${code}`);
      if (!raw) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      const record = JSON.parse(raw);
      const body = await request.json();

      if (action === 'join') {
        const memberName = String(body?.name || '').trim().slice(0, 30);
        if (!memberName) {
          return new Response(JSON.stringify({ error: 'Name required' }), { status: 400, headers: CORS_HEADERS });
        }
        record.members = Array.isArray(record.members) ? record.members : [];
        if (!record.members.includes(memberName)) record.members.push(memberName);
        record.updatedAt = Date.now();
        await env.TRACKER_DB.put(`folder:${code}`, JSON.stringify(record));
        return new Response(JSON.stringify(record), { status: 200, headers: CORS_HEADERS });
      }

      const parsedAmount = typeof body?.amount === 'number' ? body.amount : parseFloat(body?.amount);
      const cleanTitle = String(body?.title || '').trim().slice(0, 100);
      if (!cleanTitle || isNaN(parsedAmount) || !isFinite(parsedAmount) || parsedAmount <= 0) {
        return new Response(JSON.stringify({ error: 'Valid item required' }), { status: 400, headers: CORS_HEADERS });
      }
      const cleanPaidBy = String(body?.paidBy || 'Guest').trim().slice(0, 30);
      const cleanDate = typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(body.date)
        ? body.date.slice(0, 10)
        : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());

      const newExp = {
        id: 'sh-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        title: cleanTitle,
        amount: parsedAmount,
        currency: body?.currency === 'KHR' ? 'KHR' : 'USD',
        paidBy: cleanPaidBy,
        date: cleanDate,
        createdAt: Date.now(),
      };
      record.members = Array.isArray(record.members) ? record.members : [];
      if (!record.members.includes(cleanPaidBy)) record.members.push(cleanPaidBy);
      record.expenses = [newExp, ...(record.expenses || [])].slice(0, 1000);
      record.updatedAt = Date.now();
      await env.TRACKER_DB.put(`folder:${code}`, JSON.stringify(record));
      return new Response(JSON.stringify(record), { status: 201, headers: CORS_HEADERS });
    }

    const folderGetMatch = pathname.match(/^\/api\/folders\/([A-Za-z0-9]+)$/);
    if (folderGetMatch && request.method === 'GET') {
      const code = folderGetMatch[1].toUpperCase();
      if (!env?.TRACKER_DB) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      const raw = await env.TRACKER_DB.get(`folder:${code}`);
      if (!raw) {
        return new Response(JSON.stringify({ error: 'Folder not found' }), { status: 404, headers: CORS_HEADERS });
      }
      return new Response(raw, { status: 200, headers: CORS_HEADERS });
    }

    // 5. Fallback: Static Asset Delivery with SPA Routing Fallback
    if (env.ASSETS) {
      const response = await env.ASSETS.fetch(request);
      if (response.status === 404 && !pathname.includes('.')) {
        const indexRequest = new Request(new URL('/', request.url), request);
        return env.ASSETS.fetch(indexRequest);
      }
      return response;
    }

    return new Response('Not Found', { status: 404 });
  },
};
