import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { Pool } from 'pg';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Umzug } from 'umzug';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: number;
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 8000;

const useSupabase = process.env.USE_SUPABASE === 'true';

const pool = new Pool({
  ...(useSupabase
    ? {
        connectionString: process.env.DIRECT_DB_URL,
        // Supabase PostgreSQL is endpoint-facing; no host/port parsing needed
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || 'shoppinglist',
        password: process.env.DB_PASSWORD || 'shoppinglist123',
        database: process.env.DB_NAME || 'shoppinglist',
      }),
});

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use((req: any, res: any, next: any) => {
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('BODY:', req.path, JSON.stringify(req.body));
  }
  next();
});

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

async function query(text: string, params?: any[]) {
  const result = await pool.query(text, params);
  return result.rows;
}

// Enkel Postgres-lagring för migreringsstate (schema_migrations)
class PostgresMigrationStorage {
  constructor(private pool: Pool) {}

  async logMigration(params: any): Promise<void> {
    const migrationName =
      typeof params === 'string'
        ? params
        : params?.migrationName ?? params?.name ?? (Array.isArray(params) ? params[0] : 'unknown');
    await this.pool.query(
      'INSERT INTO schema_migrations (migration_name) VALUES ($1) ON CONFLICT (migration_name) DO NOTHING',
      [migrationName]
    );
  }

  async unlogMigration(params: any): Promise<void> {
    const migrationName =
      typeof params === 'string'
        ? params
        : params?.migrationName ?? params?.name ?? (Array.isArray(params) ? params[0] : 'unknown');
    await this.pool.query('DELETE FROM schema_migrations WHERE migration_name = $1', [migrationName]);
  }

  async executed(): Promise<string[]> {
    const { rows } = await this.pool.query('SELECT migration_name FROM schema_migrations ORDER BY id');
    return rows.map((r: any) => r.migration_name);
  }
}

async function runMigrations() {
  // Säkerställ att spårningstabellen finns innan umzug använder den
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      migration_name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const migrationsDir = process.env.MIGRATIONS_DIR || path.join(__dirname, '..', '..', 'infrastructure', 'migrations');

  let files: string[];
  try {
    files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  } catch {
    console.warn(`Migrationskatalog hittades inte: ${migrationsDir}`);
    return;
  }

  const migrationObjects = files.map((file) => ({
    name: file,
    up: async () => {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
      await pool.query(sql);
    },
    down: async () => {
      // Inget down-stöd för enkelhetens skull
    },
  }));

  const migrator = new Umzug({
    migrations: migrationObjects,
    storage: new PostgresMigrationStorage(pool) as any,
    context: pool,
    logger: console,
  });

  const result = await migrator.up();
  for (const m of result) {
    console.log(`Migrering tillämpad: ${m.name}`);
  }
}

async function init() {
  await runMigrations();

  app.post('/api/auth/register', async (req: any, res: any) => {
    const { username, email, password, fullName } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Användarnamn, e-post och lösenord krävs' });
    }
    try {
      const passwordHash = await hashPassword(password);
      const userRows: any[] = await query(
        'INSERT INTO users (username, email, password_hash, full_name) VALUES ($1, $2, $3, $4) RETURNING id',
        [username, email, passwordHash, fullName || null]
      );
      const userId = userRows[0].id;
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await query(
        'INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)',
        [token, userId, expiresAt]
      );
      res.json({ token, user: { id: userId, username, email, full_name: fullName || null } });
    } catch (e: any) {
      console.error('Register error:', e);
      if (e.code === '23505') {
        res.status(400).json({ error: 'Användarnamnet är redan upptaget' });
      } else {
        res.status(500).json({ error: 'Registrering misslyckades: ' + (e.message || 'okänt fel') });
      }
    }
  });

  app.post('/api/auth/login', async (req: any, res: any) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Användarnamn och lösenord krävs' });
    }
    const rows: any[] = await query(
      'SELECT id, username, password_hash FROM users WHERE username = $1',
      [username]
    );
    const row = rows[0];
    if (!row) {
      return res.status(401).json({ error: 'Felaktiga inloggningsuppgifter' });
    }
    let passwordValid = false;
    try {
      passwordValid = await bcrypt.compare(password, row.password_hash);
    } catch {
      passwordValid = false;
    }
    // Fallback för befintliga SHA256-hashade lösenord — byt till bcrypt vid nästa inloggning
    if (!passwordValid) {
      const sha256Hash = crypto.createHash('sha256').update(password).digest('hex');
      if (row.password_hash === sha256Hash) {
        passwordValid = true;
        const newHash = await bcrypt.hash(password, 12);
        await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, row.id]);
      }
    }
    if (!passwordValid) {
      return res.status(401).json({ error: 'Felaktiga inloggningsuppgifter' });
    }
    await query('DELETE FROM sessions WHERE user_id = $1', [row.id]);
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await query(
      'INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)',
      [token, row.id, expiresAt]
    );
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [row.id]);
    // Sätt session-token som httpOnly-cookie för persistent inloggning
    res.setHeader(
      'Set-Cookie',
      `token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 60 * 60}${process.env.NODE_ENV === 'production' ? '; Secure; SameSite=None' : ''}`
    );
    res.json({ token, user: { id: row.id, username: row.username } });
  });

  app.post('/api/auth/logout', authenticate, async (req: any, res: any) => {
    const authHeader = req.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    if (!token && req.headers.cookie) {
      const cookieMatch = req.headers.cookie.match(/token=([^;]+)/);
      if (cookieMatch) token = cookieMatch[1];
    }
    if (token) {
      await query('DELETE FROM sessions WHERE token = $1', [token]);
    }
    // Rensa cookien
    res.setHeader(
      'Set-Cookie',
      'token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax'
    );
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', authenticate, async (req: any, res: any) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Båda lösenorden krävs' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Nytt lösenord måste vara minst 6 tecken' });
    }
    const rows = await query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    const row = rows[0];
    if (!row) {
      return res.status(404).json({ error: 'Användare hittades inte' });
    }
    let passwordValid = false;
    try {
      passwordValid = await bcrypt.compare(currentPassword, row.password_hash);
    } catch {
      passwordValid = false;
    }
    // Fallback för befintliga SHA256-hashade lösenord
    if (!passwordValid) {
      const sha256Hash = crypto.createHash('sha256').update(currentPassword).digest('hex');
      if (row.password_hash === sha256Hash) {
        passwordValid = true;
      }
    }
    if (!passwordValid) {
      return res.status(401).json({ error: 'Nuvarande lösenord är felaktigt' });
    }
    const newHash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.userId]);
    res.json({ ok: true });
  });

  app.get('/api/auth/check-username', async (req: any, res: any) => {
    const { username } = req.query;
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }
    const rows: any[] = await query('SELECT id FROM users WHERE username = $1', [username]);
    res.json({ exists: rows.length > 0 });
  });

  app.get('/api/auth/me', authenticate, async (req: any, res: any) => {
    const rows: any[] = await query(
      'SELECT id, username, email, full_name FROM users WHERE id = $1',
      [req.userId!]
    );
    const row = rows[0];
    res.json({ user: { id: row.id, username: row.username, email: row.email, full_name: row.full_name } });
  });

  app.get('/api/lists', authenticate, async (req: any, res: any) => {
    const rows: any[] = await query(
      `SELECT l.id, l.name, l.created_at,
             CASE WHEN l.owner_id = $1 THEN 1 ELSE 0 END as is_owner,
             (SELECT COUNT(*) FROM list_items li WHERE li.list_id = l.id AND li.completed = FALSE) as item_count
      FROM lists l
      WHERE l.owner_id = $1 OR l.id IN (SELECT list_id FROM list_members WHERE user_id = $1)
      ORDER BY l.created_at DESC`,
      [req.userId!]
    );
    res.json({ lists: rows });
  });

  app.post('/api/lists', authenticate, async (req: any, res: any) => {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'List name required' });
    }
    const listRows: any[] = await query(
      'INSERT INTO lists (name, owner_id) VALUES ($1, $2) RETURNING id',
      [name, req.userId!]
    );
    const listId = listRows[0].id;
    await query(
      'INSERT INTO list_members (list_id, user_id, invited_by) VALUES ($1, $2, $3)',
      [listId, req.userId!, req.userId!]
    );
    res.json({ id: listId, name, owner_id: req.userId!, is_owner: true });
  });

  app.get('/api/lists/:id/items', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const rows: any[] = await query(
      'SELECT * FROM list_items WHERE list_id = $1 ORDER BY starred DESC, completed ASC, created_at DESC',
      [listId]
    );
    const items = rows.map((r: any) => ({
      ...r,
      completed: r.completed ? 1 : 0,
      starred: r.starred ? 1 : 0,
    }));
    res.json({ items });
  });

  app.post('/api/lists/:id/items', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const { name, created_by } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Item name required' });
    }
    const itemRows: any[] = await query(
      'INSERT INTO list_items (list_id, name, created_by) VALUES ($1, $2, $3) RETURNING *',
      [listId, name, created_by || null]
    );
    const item = { ...itemRows[0], completed: itemRows[0].completed ? 1 : 0, starred: itemRows[0].starred ? 1 : 0 };
    res.json({ item });
  });

  app.delete('/api/lists/:id/items/:itemId', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    const itemId = Number(req.params.itemId);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    await query('DELETE FROM list_items WHERE id = $1 AND list_id = $2', [itemId, listId]);
    res.json({ ok: true });
  });

  app.patch('/api/lists/:id/items/:itemId', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    const itemId = Number(req.params.itemId);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const { completed, starred, name } = req.body;
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ error: 'Item name cannot be empty' });
      }
      updates.push(`name = $${paramIndex++}`);
      params.push(name.trim());
    }
    if (completed !== undefined) {
      updates.push(`completed = $${paramIndex++}`);
      params.push(completed);
    }
    if (starred !== undefined) {
      updates.push(`starred = $${paramIndex++}`);
      params.push(starred);
    }
    if (updates.length > 0) {
      params.push(itemId, listId);
      await query(
        'UPDATE list_items SET ' + updates.join(', ') + ' WHERE id = $' + paramIndex++ + ' AND list_id = $' + paramIndex++,
        params
      );
    }
    res.json({ ok: true });
  });

  app.delete('/api/lists/:id', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    const listRows: any[] = await query('SELECT owner_id FROM lists WHERE id = $1', [listId]);
    const list = listRows[0];
    if (!list) return res.status(404).json({ error: 'List not found' });
    if (list.owner_id !== req.userId!) {
      return res.status(403).json({ error: 'Only owner can delete' });
    }
    await query('DELETE FROM list_items WHERE list_id = $1', [listId]);
    await query('DELETE FROM list_members WHERE list_id = $1', [listId]);
    await query('DELETE FROM lists WHERE id = $1', [listId]);
    res.json({ ok: true });
  });

  app.post('/api/lists/:id/invite', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }
    const userRows: any[] = await query('SELECT id FROM users WHERE username = $1', [username]);
    const userRow = userRows[0];
    if (!userRow) {
      return res.status(404).json({ error: 'User not found' });
    }
    try {
      await query(
        'INSERT INTO list_members (list_id, user_id, invited_by) VALUES ($1, $2, $3)',
        [listId, userRow.id, req.userId!]
      );
      res.json({ ok: true });
    } catch (e: any) {
      if (e.code === '23505') {
        res.status(400).json({ error: 'User already has access' });
      } else {
        res.status(500).json({ error: 'Invite failed' });
      }
    }
  });

  app.get('/api/lists/:id/members', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const rows: any[] = await query(
      'SELECT u.id, u.username, u.email, lm.created_at FROM list_members lm JOIN users u ON u.id = lm.user_id WHERE lm.list_id = $1 AND u.id <> $2',
      [listId, req.userId!]
    );
    res.json({ members: rows.map((r: any) => ({ id: r.id, username: r.username, email: r.email, created_at: r.created_at })) });
  });

  app.delete('/api/lists/:id/members/:userId', authenticate, async (req: any, res: any) => {
    const listId = Number(req.params.id);
    const userId = Number(req.params.userId);
    if (!(await hasListAccess(listId, req.userId!))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const listRows: any[] = await query('SELECT owner_id FROM lists WHERE id = $1', [listId]);
    const list = listRows[0];
    if (!list) return res.status(404).json({ error: 'List not found' });
    if (list.owner_id !== req.userId!) {
      return res.status(403).json({ error: 'Only owner can remove members' });
    }
    if (userId === req.userId!) {
      return res.status(400).json({ error: 'Cannot remove yourself' });
    }
    await query('DELETE FROM list_members WHERE list_id = $1 AND user_id = $2', [listId, userId]);
    res.json({ ok: true });
  });

  // === Search endpoints ===
  app.get('/api/search', authenticate, async (req: any, res: any) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ results: [] });
    }
    const rows: any[] = await query(
      `SELECT li.id, li.name, li.completed, li.starred, li.created_at, li.list_id,
              l.name as list_name
       FROM list_items li
       JOIN lists l ON l.id = li.list_id
       WHERE l.id IN (
         SELECT id FROM lists WHERE owner_id = $1
         UNION
         SELECT list_id FROM list_members WHERE user_id = $1
       )
       AND li.name ILIKE $2
       ORDER BY li.created_at DESC
       LIMIT 50`,
      [req.userId!, `%${q}%`]
    );
    res.json({ results: rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      completed: r.completed ? 1 : 0,
      starred: r.starred ? 1 : 0,
      created_at: r.created_at,
      list_id: r.list_id,
      list_name: r.list_name,
    })) });
  });

  async function authenticate(req: any, res: any, next: any) {
    const authHeader = req.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    // Fallback: läs token från httpOnly-cookie via cookie-parser
    if (!token && req.cookies?.token) token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const rows: any[] = await query(
      'SELECT user_id FROM sessions WHERE token = $1 AND expires_at > NOW()',
      [token]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.userId = rows[0].user_id;
    next();
  }

  async function hasListAccess(listId: number, userId: number): Promise<boolean> {
    const rows: any[] = await query(
      'SELECT 1 FROM lists WHERE id = $1 AND owner_id = $2 UNION SELECT 1 FROM list_members WHERE list_id = $1 AND user_id = $2 LIMIT 1',
      [listId, userId]
    );
    return rows.length > 0;
  }

  // === Admin endpoints ===
  async function isAdmin(req: any, res: any, next: any) {
    const authHeader = req.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    // Fallback: läs token från httpOnly-cookie via cookie-parser
    if (!token && req.cookies?.token) token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const rows: any[] = await query(
      'SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1 AND s.expires_at > NOW()',
      [token]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    if (rows[0].username !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.userId = rows[0].id;
    next();
  }

  app.get('/api/admin/users', isAdmin, async (_req: any, res: any) => {
    const page = Math.max(1, Number(_req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(_req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const countRows: any[] = await query('SELECT COUNT(*) as c FROM users');
    const total = Number(countRows[0].c);

    const rows: any[] = await query(
      'SELECT u.id, u.username, u.email, u.full_name, u.last_login, u.created_at FROM users u ORDER BY u.created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    res.json({
      users: rows.map((r: any) => ({
        id: r.id,
        username: r.username,
        email: r.email,
        full_name: r.full_name,
        last_login: r.last_login,
        created_at: r.created_at
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  app.get('/api/admin/users/:id/lists', isAdmin, async (req: any, res: any) => {
    const userId = Number(req.params.id);
    const rows: any[] = await query(
      `SELECT l.id, l.name, l.created_at,
             (SELECT COUNT(*) FROM list_items li WHERE li.list_id = l.id) as item_count
      FROM lists l WHERE l.owner_id = $1 ORDER BY l.created_at DESC`,
      [userId]
    );
    res.json({ lists: rows });
  });

  // Admin dashboard: statistik
  app.get('/api/admin/stats', isAdmin, async (_req: any, res: any) => {
    const userCount: any[] = await query('SELECT COUNT(*) as c FROM users');
    const listCount: any[] = await query('SELECT COUNT(*) as c FROM lists');
    const itemCount: any[] = await query('SELECT COUNT(*) as c FROM list_items');
    res.json({
      user_count: Number(userCount[0].c),
      list_count: Number(listCount[0].c),
      item_count: Number(itemCount[0].c),
    });
  });

  // Admin dashboard: alla listor med ägare (paginering)
  app.get('/api/admin/lists', isAdmin, async (_req: any, res: any) => {
    const page = Math.max(1, Number(_req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(_req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const countRows: any[] = await query('SELECT COUNT(*) as c FROM lists');
    const total = Number(countRows[0].c);

    const rows: any[] = await query(
      `SELECT l.id, l.name, l.created_at,
             (SELECT COUNT(*) FROM list_items li WHERE li.list_id = l.id) as item_count,
             u.username as owner_name
      FROM lists l
      JOIN users u ON u.id = l.owner_id
      ORDER BY l.created_at DESC
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json({
      lists: rows.map(r => ({ ...r, item_count: Number(r.item_count) })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  });

  // Admin dashboard: alla varor (senaste, paginerat)
  app.get('/api/admin/items', isAdmin, async (_req: any, res: any) => {
    const page = Math.max(1, Number(_req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(_req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const countRows: any[] = await query('SELECT COUNT(*) as c FROM list_items');
    const total = Number(countRows[0].c);

    const rows: any[] = await query(
      `SELECT li.id, li.name, li.completed, li.starred, li.created_at,
             l.name as list_name,
             u.username as owner_name
      FROM list_items li
      JOIN lists l ON l.id = li.list_id
      JOIN users u ON u.id = l.owner_id
      ORDER BY li.created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json({
      items: rows.map(r => ({
        ...r,
        completed: r.completed ? 1 : 0,
        starred: r.starred ? 1 : 0,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  // Admin dashboard: senaste händelser oavsett tabell (användare, listor, varor, paginerat)
  app.get('/api/admin/recent', isAdmin, async (_req: any, res: any) => {
    const page = Math.max(1, Number(_req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(_req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const users: any[] = await query(
      `SELECT id, username as name, 'user' as type, created_at,
             username as owner_name
      FROM users`
    );
    const lists: any[] = await query(
      `SELECT l.id, l.name as name, 'list' as type, l.created_at,
             u.username as owner_name
      FROM lists l
      JOIN users u ON u.id = l.owner_id`
    );
    const items: any[] = await query(
      `SELECT li.id, li.name as name, 'item' as type, li.created_at,
             u.username as owner_name
      FROM list_items li
      JOIN lists l ON l.id = li.list_id
      JOIN users u ON u.id = l.owner_id`
    );

    const all = [...users, ...lists, ...items]
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const total = all.length;
    const paginated = all.slice(offset, offset + limit);

    res.json({
      recent: paginated,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  // Test-only endpoint: truncate all test data tables
  if (process.env.NODE_ENV !== 'production') {
    app.post('/api/_test/cleanup', async (_req: any, res: any) => {
      try {
        await query('TRUNCATE list_items, list_members, lists, users, sessions RESTART IDENTITY CASCADE');
        // Re-create admin user after cleanup
        const bcrypt = await import('bcrypt');
        const adminHash = await bcrypt.hash('admin', 12);
        await query('INSERT INTO users (username, email, password_hash, full_name) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING', ['admin', 'admin@local', adminHash, 'Admin User']);
        res.json({ ok: true });
      } catch (err: any) {
        console.error('Test cleanup failed:', err);
        res.status(500).json({ error: err.message });
      }
    });
  }

  const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
  app.use(express.static(frontendDist));

  // Mockup-bilder som används av den separata landningssidan
  const mockupDir = path.join(__dirname, '..', '..', 'frontend', 'mockup');
  app.use('/mockup', express.static(mockupDir));

  // Landningssidan serveras separat från React-appen (kommer att ligga i egen S3-mapp senare)
  const landingDir = path.join(__dirname, '..', '..', 'frontend', 'landing');
  app.get('/landing', (_req: any, res: any) => {
    res.sendFile(path.join(landingDir, 'index.html'));
  });

  app.get('*', (req: any, res: any) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });

  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error: ' + (err.message || 'unknown') });
  });

  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

init().catch((err) => {
  console.error('Failed to initialize backend:', err);
  process.exit(1);
});
