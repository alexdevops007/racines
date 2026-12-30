import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { ensureIndexes } from '../src/db.js';
import { hashPassword, digest, token } from '../src/security.js';
import { createMemoryDatabase } from './memory-db.js';

const origin = 'http://localhost:3000';
const password = 'Test-Only-Password-890!';
let server, client, db, app, passwordHash;
const blobs = new Map();
let reads = 0;
const config = { origins: [origin], production: false, secureCookies: false, trustProxy: false, sessionDays: 7, storageDriver: 'local', localDir: '/tmp/racines-test-unused' };

before(async () => {
  if (process.env.RACINES_TEST_DB === 'memory') {
    console.log('TEST MODE: in-memory test double — HTTP/security behavior only; MongoDB persistence is NOT tested.');
    db = createMemoryDatabase();
  } else {
    console.log('TEST MODE: real MongoDB — set MONGODB_TEST_URI to use your test server, or download a disposable mongod.');
    if (!process.env.MONGODB_TEST_URI) server = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || '8.0.17' } });
    client = new MongoClient(process.env.MONGODB_TEST_URI || server.getUri());
    await client.connect(); db = client.db(`racines_test_${Date.now()}`);
  }
  await ensureIndexes(db);
  passwordHash = await hashPassword(password);
  app = createApp({ db, config, rateLimits: false, storage: {
    async put(key, buffer) { blobs.set(key, buffer); },
    async get(key) { reads++; return blobs.get(key) || Buffer.from('fake-webp'); },
    async delete(key) { blobs.delete(key); },
  } });
});

beforeEach(async () => {
  const collections = await db.collections();
  await Promise.all(collections.map(collection => collection.deleteMany({})));
  blobs.clear(); reads = 0;
  await db.collection('families').insertMany([
    { id: 'family-a', name: 'Famille A', publicSlug: 'famille-a', isPublic: false, rootPersonId: 'a-father', history: 'Histoire privée A', createdAt: '2026-01-01' },
    { id: 'family-b', name: 'Famille B', publicSlug: 'famille-b', isPublic: false, rootPersonId: 'b-father', history: 'Histoire privée B', createdAt: '2026-01-01' },
  ]);
  await db.collection('users').insertMany([
    { id: 'central', email: 'central@example.test', name: 'Central', passwordHash, isPlatformAdmin: true },
    { id: 'admin-a', email: 'admin-a@example.test', name: 'Admin A', passwordHash, familyId: 'family-a', isPlatformAdmin: false },
    { id: 'editor-a', email: 'editor-a@example.test', name: 'Editor A', passwordHash, familyId: 'family-a', isPlatformAdmin: false },
    { id: 'viewer-a', email: 'viewer-a@example.test', name: 'Viewer A', passwordHash, familyId: 'family-a', isPlatformAdmin: false },
    { id: 'viewer-b', email: 'viewer-b@example.test', name: 'Viewer B', passwordHash, familyId: 'family-b', isPlatformAdmin: false },
    { id: 'returning-a', email: 'returning-a@example.test', name: 'Ancien membre A', passwordHash, familyId: 'family-a', isPlatformAdmin: false },
  ]);
  await db.collection('memberships').insertMany([
    { id: 'membership-admin-a', familyId: 'family-a', userId: 'admin-a', role: 'admin' },
    { id: 'membership-editor-a', familyId: 'family-a', userId: 'editor-a', role: 'editor' },
    { id: 'membership-viewer-a', familyId: 'family-a', userId: 'viewer-a', role: 'viewer' },
    { id: 'membership-viewer-b', familyId: 'family-b', userId: 'viewer-b', role: 'viewer' },
  ]);
  await db.collection('persons').insertMany([
    { id: 'a-father', familyId: 'family-a', firstName: 'Père', lastName: 'A', gender: 'male', birthDate: '1950-01-01' },
    { id: 'a-mother', familyId: 'family-a', firstName: 'Mère', lastName: 'A', gender: 'female', birthDate: '1955-01-01' },
    { id: 'a-child', familyId: 'family-a', firstName: 'Enfant', lastName: 'A', birthDate: '1980-01-01' },
    { id: 'a-second', familyId: 'family-a', firstName: 'Autre', lastName: 'A', birthDate: '1952-01-01' },
    { id: 'b-father', familyId: 'family-b', firstName: 'Père', lastName: 'SECRET-B', birthDate: '1948-01-01' },
  ]);
  await db.collection('media').insertMany([
    { id: 'media-a', familyId: 'family-a', title: 'Image A', contentType: 'image/webp', objectKey: 'secret/a.webp' },
    { id: 'media-b', familyId: 'family-b', title: 'Image SECRET-B', contentType: 'image/webp', objectKey: 'secret/b.webp' },
  ]);
});

after(async () => { if (db) await db.dropDatabase(); await client?.close(); await server?.stop(); });

async function login(account = 'admin-a') {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/login').set('Origin', origin).send({ email: `${account}@example.test`, password }).expect(200);
  return { agent, csrf: response.body.csrfToken, response };
}
const send = (session, method, url, body) => session.agent[method](url).set('Origin', origin).set('X-CSRF-Token', session.csrf).send(body);

test('unauthenticated requests cannot enumerate families or load image content', async () => {
  await request(app).get('/api/families').expect(401);
  await request(app).get('/api/families/family-a/media/media-a/content').expect(401);
  assert.equal(reads, 0);
});

test('the local Nuxt proxy header stays untrusted without a rate-limit warning', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  const proxiedApp = createApp({ db, config, storage: {
    async put() {},
    async get() { return Buffer.from('unused'); },
    async delete() {},
  } });
  assert.equal(proxiedApp.get('trust proxy'), false);
  await request(proxiedApp)
    .get('/api/families')
    .set('X-Forwarded-For', '203.0.113.42')
    .expect(401);
  assert.equal(
    errors.mock.calls.some(({ arguments: args }) =>
      args.some((argument) => argument?.code === 'ERR_ERL_UNEXPECTED_X_FORWARDED_FOR'),
    ),
    false,
  );
});

test('session cookie is HttpOnly, SameSite=Lax, scoped to API and never returned as JSON', async () => {
  const session = await login();
  const cookie = session.response.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Lax/); assert.match(cookie, /Path=\/api/);
  assert.deepEqual(Object.keys(session.response.body).sort(), ['csrfToken', 'user']);
  assert.equal('passwordHash' in session.response.body.user, false);
  const stored = await db.collection('sessions').findOne({ userId: 'admin-a' });
  assert.equal(stored.tokenHash.length, 64);
  assert.equal(cookie.includes(stored.tokenHash), false);
});

test('a member sees only their family; central administration stays outside family data', async () => {
  const viewer = await login('viewer-a');
  const result = await viewer.agent.get('/api/families').expect(200);
  assert.deepEqual(result.body.families.map(item => item.id), ['family-a']);
  assert.equal(JSON.stringify(result.body).includes('Famille B'), false);
  const central = await login('central');
  assert.equal((await central.agent.get('/api/families').expect(200)).body.families.length, 0);
  const directory = await central.agent.get('/api/platform/families').expect(200);
  assert.equal(directory.body.families.length, 2);
  assert.equal(JSON.stringify(directory.body).includes('Histoire privée A'), false);
  assert.equal('history' in directory.body.families[0], false);
  assert.equal('rootPersonId' in directory.body.families[0], false);
  await central.agent.get('/api/families/family-a/tree').expect(404);
});

test('workspace bootstrap returns only the current authorized tree or central directory, with no cache', async () => {
  await request(app).get('/api/workspace').expect(401);
  const viewer = await login('viewer-a');
  await db.collection('memberships').insertOne({ id: 'stray', familyId: 'family-b', userId: 'viewer-a', role: 'admin' });
  const workspace = await viewer.agent.get('/api/workspace?familyId=family-b').expect(200);
  assert.equal(workspace.headers['cache-control'], 'no-store');
  assert.deepEqual(workspace.body.families.map(family => [family.id, family.role]), [['family-a', 'viewer']]);
  assert.equal(workspace.body.tree.persons.length, 4);
  assert.ok(workspace.body.tree.persons.every(person => person.familyId === 'family-a'));
  assert.deepEqual(workspace.body.platformFamilies, []);
  assert.equal('stories' in workspace.body, false);
  assert.equal('media' in workspace.body, false);
  assert.equal('members' in workspace.body, false);
  assert.equal('events' in workspace.body, false);
  assert.equal(JSON.stringify(workspace.body).includes('SECRET-B'), false);
  await db.collection('memberships').deleteOne({ id: 'membership-viewer-a' });
  const revoked = await viewer.agent.get('/api/workspace').expect(200);
  assert.deepEqual(revoked.body.families, []);
  assert.equal(revoked.body.tree, null);

  const central = await login('central');
  await db.collection('memberships').insertOne({ id: 'legacy-central', familyId: 'family-a', userId: 'central', role: 'admin' });
  const directory = await central.agent.get('/api/workspace').expect(200);
  assert.equal(directory.body.tree, null);
  assert.deepEqual(directory.body.families, []);
  assert.equal(directory.body.platformFamilies.length, 2);
  assert.equal(directory.body.platformFamilies.find(family => family.id === 'family-a').adminCount, 1);
  assert.equal(JSON.stringify(directory.body).includes('Histoire privée A'), false);
});

test('central administration creates a tenant and delegates it to its first family admin', async () => {
  const central = await login('central');
  const created = await send(central, 'post', '/api/platform/families', {
    name: 'Famille Durand',
    adminEmail: 'admin-durand@example.test',
  }).expect(201);
  assert.equal(created.body.family.name, 'Famille Durand');
  assert.equal(created.body.family.isPublic, false);
  assert.equal(created.body.invitation.role, 'admin');
  assert.match(created.body.family.publicSlug, /^famille-durand/);
  assert.equal((await db.collection('memberships').countDocuments({ familyId: created.body.family.id })), 0);
  await central.agent.get(`/api/families/${created.body.family.id}/tree`).expect(404);

  const familyAdmin = request.agent(app);
  const accepted = await familyAdmin.post('/api/auth/accept-invitation').set('Origin', origin).send({
    token: created.body.token,
    name: 'Admin Durand',
    password,
  }).expect(201);
  const familyId = created.body.family.id;
  const families = await familyAdmin.get('/api/families').expect(200);
  assert.deepEqual(families.body.families.map(item => [item.id, item.role]), [[familyId, 'admin']]);
  await familyAdmin.post(`/api/families/${familyId}/invitations`)
    .set('Origin', origin)
    .set('X-CSRF-Token', accepted.body.csrfToken)
    .send({ email: 'proche-durand@example.test', role: 'viewer' })
    .expect(201);
});

test('the public tree is opt-in and exposes only explicitly published people and links', async () => {
  await request(app).get('/api/public/families/famille-a').expect(404);
  const admin = await login();
  await send(admin, 'patch', '/api/families/family-a/persons/a-father', { isPublic: true }).expect(200);
  await send(admin, 'patch', '/api/families/family-a/persons/a-child', { isPublic: true }).expect(200);
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  await send(admin, 'patch', '/api/families/family-a', { isPublic: true }).expect(200);

  const published = await request(app).get('/api/public/families/famille-a').expect(200);
  assert.deepEqual(published.body.persons.map(person => person.id).sort(), ['a-child', 'a-father']);
  assert.equal(published.body.parentLinks.length, 1);
  assert.equal(JSON.stringify(published.body).includes('a-mother'), false);
  assert.equal(JSON.stringify(published.body).includes('Histoire privée A'), false);
  assert.equal('location' in published.body.persons[0], false);
  assert.equal('bio' in published.body.persons[0], false);
  assert.equal('photoId' in published.body.persons[0], false);
});

test('the family admin can publish a selection and revoke the link for anonymous readers', async () => {
  const admin = await login();
  const viewer = await login('viewer-a');
  const settings = '/api/families/family-a';
  const link = '/api/public/families/famille-a';
  const selection = { isPublic: true, publicPersonIds: ['a-father', 'a-child'] };
  await send(viewer, 'patch', settings, selection).expect(403);
  await send(admin, 'patch', settings, { ...selection, publicPersonIds: ['a-father', 'b-father'] }).expect(404);
  await request(app).get(link).expect(404);
  assert.equal(await db.collection('persons').countDocuments({ isPublic: true }), 0);
  await db.collection('persons').updateOne({ id: 'a-father' }, { $set: {
    bio: 'Private text', location: 'Private location', photoId: 'media-a',
  } });
  await send(admin, 'post', settings + '/parent-links', {
    parentId: 'a-father', childId: 'a-child', kind: 'biological',
  }).expect(201);
  const saved = await send(admin, 'patch', settings, selection).expect(200);
  assert.equal('publicPersonIds' in saved.body.family, false);
  const published = await request(app).get(link).expect(200).expect('Cache-Control', 'no-store');
  assert.deepEqual(published.body.persons.map(person => person.id).sort(), ['a-child', 'a-father']);
  assert.equal(published.body.parentLinks.length, 1);
  assert.doesNotMatch(JSON.stringify(published.body), /Private text|Private location|media-a|Histoire privée|SECRET-B/);
  await send(admin, 'patch', settings, { publicPersonIds: ['a-child'] }).expect(200);
  const reduced = await request(app).get(link).expect(200);
  assert.deepEqual(reduced.body.persons.map(person => person.id), ['a-child']);
  assert.equal(reduced.body.family.rootPersonId, 'a-child');
  assert.equal(reduced.body.parentLinks.length, 0);
  await send(admin, 'patch', settings, { isPublic: false }).expect(200);
  await request(app).get(link).expect(404);
});

test('login can return the authorized workspace in one response without a second family lookup by the client', async () => {
  const agent = request.agent(app);
  const loginResponse = await agent.post('/api/auth/login?workspace=1&familyId=family-b')
    .set('Origin', origin).send({ email: 'viewer-a@example.test', password })
    .expect(200).expect('Cache-Control', 'no-store');
  assert.deepEqual(loginResponse.body, (await agent.get('/api/workspace').expect(200)).body);
  assert.deepEqual(loginResponse.body.families.map(f => f.id), ['family-a']);
  assert.ok(loginResponse.body.tree.persons.every(p => p.familyId === 'family-a'));
  assert.equal(loginResponse.body.platformFamilies.length, 0);
  assert.doesNotMatch(JSON.stringify(loginResponse.body), /SECRET-B|passwordHash|objectKey/);
  const central = await request(app).post('/api/auth/login?workspace=1')
    .set('Origin', origin).send({ email: 'central@example.test', password }).expect(200);
  assert.equal(central.body.tree, null);
  assert.equal(central.body.platformFamilies.length, 2);
  assert.equal(central.body.families.length, 0);
});

test('family B endpoints do not reveal content or storage objects to family A', async () => {
  const viewer = await login('viewer-a');
  for (const endpoint of ['tree', 'stories', 'media', 'members', 'audit', 'export', 'media/media-b/content']) {
    const result = await viewer.agent.get(`/api/families/family-b/${endpoint}`).expect(404);
    assert.equal(JSON.stringify(result.body).includes('SECRET-B'), false);
  }
  assert.equal(reads, 0);
});

test('guessing another family record under an authorized family returns generic 404', async () => {
  const admin = await login();
  await send(admin, 'patch', '/api/families/family-a/persons/b-father', { firstName: 'Intrusion' }).expect(404);
  await send(admin, 'delete', '/api/families/family-a/persons/b-father').expect(404);
  await admin.agent.get('/api/families/family-a/media/media-b/content').expect(404);
  assert.equal((await db.collection('persons').findOne({ id: 'b-father' })).firstName, 'Père');
});

test('viewer cannot mutate via direct API, editor cannot administer accounts', async () => {
  const viewer = await login('viewer-a');
  await send(viewer, 'post', '/api/families/family-a/persons', { firstName: 'Test', lastName: 'A' }).expect(403);
  await send(viewer, 'delete', '/api/families/family-a/media/media-a').expect(403);
  await viewer.agent.get('/api/families/family-a/export').expect(403);
  const editor = await login('editor-a');
  await send(editor, 'post', '/api/families/family-a/invitations', { email: 'x@example.test', role: 'admin' }).expect(403);
  await send(editor, 'patch', '/api/families/family-a', { name: 'Autre' }).expect(403);
  await send(editor, 'patch', '/api/families/family-a/persons/a-child', { isPublic: true }).expect(403);
});

test('mutation rejects missing CSRF and rejects untrusted Origin, including login', async () => {
  const admin = await login();
  await admin.agent.post('/api/families/family-a/persons').set('Origin', origin).send({ firstName: 'X', lastName: 'A' }).expect(403);
  await admin.agent.post('/api/families/family-a/persons').set('Origin', 'https://attacker.example').set('X-CSRF-Token', admin.csrf).send({ firstName: 'X', lastName: 'A' }).expect(403);
  await request(app).post('/api/auth/login').set('Origin', 'https://attacker.example').send({ email: 'admin-a@example.test', password }).expect(403);
});

test('mass assignment and cross-family photo references are rejected', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/persons', { firstName: 'X', lastName: 'A', familyId: 'family-b' }).expect(422);
  await send(admin, 'patch', '/api/families/family-a/persons/a-child', { isPlatformAdmin: true }).expect(422);
  await send(admin, 'patch', '/api/families/family-a/persons/a-child', { photoId: 'media-b' }).expect(404);
});

test('parenthood works without marriage, but self links, cycles and cross-family parents are refused', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-child', childId: 'a-child', kind: 'biological' }).expect(422);
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-child', childId: 'a-father', kind: 'adoptive' }).expect(422);
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'b-father', childId: 'a-child', kind: 'biological' }).expect(404);
  assert.equal(await db.collection('unions').countDocuments({ familyId: 'family-a' }), 0);
});

test('twin links are explicit, family-scoped, editable, and public only when both people are published', async () => {
  const admin = await login();
  const viewer = await login('viewer-a');
  const base = '/api/families/family-a';
  const links = base + '/twin-links';
  await send(viewer, 'post', links, { personIds: ['a-child', 'a-second'] }).expect(403);
  await send(admin, 'post', links, { personIds: ['a-child', 'a-child'] }).expect(422);
  await send(admin, 'post', links, { personIds: ['a-child', 'b-father'] }).expect(404);
  const created = await send(admin, 'post', links, {
    personIds: ['a-child', 'a-second'],
  }).expect(201);
  const twinId = created.body.twinLink.id;
  await send(admin, 'post', links, { personIds: ['a-second', 'a-child'] }).expect(422);
  await send(viewer, 'delete', links + '/' + twinId).expect(403);
  const tree = await admin.agent.get(base + '/tree').expect(200);
  assert.deepEqual(tree.body.twinLinks.map(link => link.personIds), [['a-child', 'a-second']]);

  await send(admin, 'patch', base, {
    isPublic: true,
    publicPersonIds: ['a-child', 'a-second'],
  }).expect(200);
  const publishedPair = await request(app).get('/api/public/families/famille-a').expect(200);
  assert.equal(publishedPair.body.twinLinks.length, 1);
  await send(admin, 'patch', base, { publicPersonIds: ['a-child'] }).expect(200);
  const publishedSingle = await request(app).get('/api/public/families/famille-a').expect(200);
  assert.deepEqual(publishedSingle.body.twinLinks, []);

  await send(admin, 'delete', links + '/' + twinId).expect(200);
  assert.equal(await db.collection('twinLinks').countDocuments({ familyId: 'family-a' }), 0);
  await send(admin, 'delete', '/api/families/family-b/twin-links/' + twinId).expect(404);
});

test('an editor can correct a parent link in place without allowing cycles, duplicates or foreign references', async () => {
  const editor = await login('editor-a');
  const viewer = await login('viewer-a');
  const links = '/api/families/family-a/parent-links';
  const original = await send(editor, 'post', links, { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  const path = links + '/' + original.body.parentLink.id;
  await send(editor, 'post', links, { parentId: 'a-child', childId: 'a-second', kind: 'guardian' }).expect(201);
  await send(viewer, 'patch', path, { kind: 'adoptive' }).expect(403);
  await send(editor, 'patch', path, { familyId: 'family-b' }).expect(422);
  await send(editor, 'patch', path, { parentId: 'b-father' }).expect(404);
  await send(editor, 'patch', path, { parentId: 'a-second', kind: 'guardian' }).expect(422);
  await send(editor, 'patch', path, { parentId: 'a-child', childId: 'a-second', kind: 'guardian' }).expect(422);
  const updated = await send(editor, 'patch', path, { parentId: 'a-mother', kind: 'adoptive' }).expect(200);
  assert.deepEqual(updated.body.parentLink, { ...original.body.parentLink, parentId: 'a-mother', kind: 'adoptive' });
  const reversed = await send(editor, 'patch', path, { parentId: 'a-child', childId: 'a-mother' }).expect(200);
  assert.equal(reversed.body.parentLink.id, original.body.parentLink.id);
  assert.equal(await db.collection('parentLinks').countDocuments({ familyId: 'family-a' }), 2);
  await db.collection('memberships').deleteOne({ id: 'membership-editor-a' });
  await send(editor, 'patch', path, { kind: 'guardian' }).expect(404);
});

test('editing an existing union checks the resulting partners and dates before saving it', async () => {
  const admin = await login();
  const viewer = await login('viewer-a');
  const base = '/api/families/family-a';
  await send(admin, 'post', base + '/parent-links', { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  const original = await send(admin, 'post', base + '/unions', { partnerIds: ['a-father', 'a-mother'], status: 'married', startDate: '1979-03-01' }).expect(201);
  const path = base + '/unions/' + original.body.union.id;
  await send(viewer, 'patch', path, { status: 'divorced' }).expect(403);
  await send(admin, 'patch', path, { partnerIds: ['a-father', 'b-father'] }).expect(404);
  await send(admin, 'patch', path, { partnerIds: ['a-father', 'a-child'] }).expect(422);
  await send(admin, 'patch', path, { endDate: '1978-03-01' }).expect(422);
  const change = { partnerIds: ['a-father', 'a-second'], status: 'divorced', endDate: '2000-01-01' };
  const updated = await send(admin, 'patch', path, change).expect(200);
  assert.deepEqual(updated.body.union, { ...original.body.union, ...change });
  const tree = await admin.agent.get(base + '/tree').expect(200);
  assert.deepEqual(tree.body.unions, [updated.body.union]);
  assert.equal(tree.body.parentLinks.length, 1);
});

test('marriage does not invent children and biological parent limit is enforced', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/unions', { partnerIds: ['a-father', 'a-mother'], status: 'married' }).expect(201);
  assert.equal(await db.collection('parentLinks').countDocuments({ familyId: 'family-a' }), 0);
  for (const parentId of ['a-father', 'a-mother']) await send(admin, 'post', '/api/families/family-a/parent-links', { parentId, childId: 'a-child', kind: 'biological' }).expect(201);
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-second', childId: 'a-child', kind: 'biological' }).expect(422);
});

test('union records cannot encode a supplementary introduction', async () => {
  const admin = await login();
  const base = '/api/families/family-a';
  await send(admin, 'post', base + '/unions', {
    partnerIds: ['a-father', 'a-mother'], status: 'married',
  }).expect(201);
  await send(admin, 'post', base + '/unions', {
    partnerIds: ['a-father', 'a-second'], status: 'partnered',
    role: 'supplementary', introducedById: 'a-mother',
  }).expect(422);
  assert.equal(await db.collection('parentLinks').countDocuments({ familyId: 'family-a' }), 0);
  assert.equal(await db.collection('unions').countDocuments({ familyId: 'family-a' }), 1);
});

test('a supplementary introduction is a separate root-partner relationship with scoped permissions', async () => {
  const admin = await login();
  const base = '/api/families/family-a';
  await db.collection('persons').insertMany([
    { id: 'a-presented', familyId: 'family-a', firstName: 'Présentée', gender: 'female' },
    { id: 'a-third', familyId: 'family-a', firstName: 'Présentatrice B', gender: 'female' },
    { id: 'a-male-partner', familyId: 'family-a', firstName: 'Partenaire homme', gender: 'male' },
  ]);
  for (const partnerId of ['a-mother', 'a-second', 'a-presented', 'a-third', 'a-male-partner'])
    await send(admin, 'post', base + '/unions', {
      partnerIds: ['a-father', partnerId], status: 'married',
    }).expect(201);
  await db.collection('parentLinks').insertOne({
    id: 'parent-second-child', familyId: 'family-a', parentId: 'a-second', childId: 'a-child', kind: 'guardian',
  });

  const created = await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-mother',
  }).expect(201);
  const introductionId = created.body.supplementaryIntroduction.id;
  assert.equal(created.body.supplementaryIntroduction.presentedPersonId, 'a-presented');
  assert.equal(created.body.supplementaryIntroduction.presenterPersonId, 'a-mother');
  assert.equal(await db.collection('unions').countDocuments({ familyId: 'family-a' }), 5);
  assert.equal(await db.collection('parentLinks').countDocuments({ familyId: 'family-a' }), 1);
  assert.equal((await admin.agent.get(base + '/tree').expect(200)).body.supplementaryIntroductions.length, 1);

  await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-second',
  }).expect(422);
  await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-child', presenterPersonId: 'a-mother',
  }).expect(422);
  await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-father',
  }).expect(422);
  await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-male-partner',
  }).expect(422);
  await send(admin, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-third', familyId: 'family-b',
  }).expect(422);
  await send(admin, 'patch', base + `/supplementary-introductions/${introductionId}`, {
    presenterPersonId: 'a-third',
  }).expect(200);
  await send(admin, 'delete', '/api/families/family-b/supplementary-introductions/' + introductionId).expect(404);
  const viewer = await login('viewer-a');
  await send(viewer, 'post', base + '/supplementary-introductions', {
    presentedPersonId: 'a-presented', presenterPersonId: 'a-mother',
  }).expect(403);
  await send(admin, 'delete', base + `/supplementary-introductions/${introductionId}`).expect(200);
  assert.equal(await db.collection('supplementaryIntroductions').countDocuments({ familyId: 'family-a' }), 0);
});

test('updating dates cannot invalidate known biological parent ordering', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  await send(admin, 'patch', '/api/families/family-a/persons/a-father', { birthDate: '1990-01-01' }).expect(422);
  assert.equal((await db.collection('persons').findOne({ id: 'a-father' })).birthDate, '1950-01-01');
});

test('person deletion cascades links but protects the selected root', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/parent-links', { parentId: 'a-father', childId: 'a-child', kind: 'biological' }).expect(201);
  await send(admin, 'delete', '/api/families/family-a/persons/a-father').expect(409);
  await send(admin, 'delete', '/api/families/family-a/persons/a-child').expect(200);
  assert.equal(await db.collection('parentLinks').countDocuments({ childId: 'a-child' }), 0);
});

test('authenticated image read hides the object key; export omits credentials and keys', async () => {
  const admin = await login();
  const gallery = await admin.agent.get('/api/families/family-a/media').expect(200);
  assert.equal('objectKey' in gallery.body.media[0], false);
  await admin.agent.get('/api/families/family-a/media/media-a/content').expect(200).expect('Cache-Control', 'no-store');
  assert.equal(reads, 1);
  const result = await admin.agent.get('/api/families/family-a/export').expect(200);
  assert.equal(JSON.stringify(result.body).includes('secret/'), false);
  assert.equal(JSON.stringify(result.body).includes('passwordHash'), false);
  assert.equal(result.body.persons.some(person => person.familyId !== 'family-a'), false);
});

test('uploads validate actual image bytes and normalize valid photos privately', async () => {
  const admin = await login();
  await admin.agent.post('/api/families/family-a/media').set('Origin', origin).set('X-CSRF-Token', admin.csrf).attach('file', Buffer.from('<script>alert(1)</script>'), { filename: 'fake.jpg', contentType: 'image/jpeg' }).expect(422);
  const image = await sharp({ create: { width: 1200, height: 1000, channels: 3, background: '#6655bb' } }).png().toBuffer();
  const result = await admin.agent.post('/api/families/family-a/media').set('Origin', origin).set('X-CSRF-Token', admin.csrf).field('title', 'Portrait test').field('personId', 'a-child').attach('file', image, { filename: 'portrait.png', contentType: 'image/png' }).expect(201);
  assert.equal(result.body.media.contentType, 'image/webp');
  assert.equal(blobs.size, 2);
  assert.equal('thumbnailKey' in result.body.media, false);
  const mediaId = result.body.media.id;
  const stored = await db.collection('media').findOne({ id: mediaId });
  const preview = await admin.agent.get(`/api/families/family-a/media/${mediaId}/content?size=thumb`).expect(200).expect('Cache-Control', 'no-store');
  const original = await admin.agent.get(`/api/families/family-a/media/${mediaId}/content`).expect(200);
  assert.equal((await sharp(preview.body).metadata()).width, 640);
  assert.equal((await sharp(original.body).metadata()).width, 1200);
  assert.ok(preview.body.length < original.body.length);
  assert.equal((await admin.agent.get('/api/families/family-a/media').expect(200)).body.media.some(item => 'thumbnailKey' in item), false);
  const foreign = await login('viewer-b');
  const readsBeforeDenial = reads;
  await foreign.agent.get(`/api/families/family-a/media/${mediaId}/content?size=thumb`).expect(404);
  assert.equal(reads, readsBeforeDenial);
  // A pre-existing media record remains readable without a stored variant.
  await db.collection('media').updateOne({ id: mediaId }, { $unset: { thumbnailKey: '' } });
  const legacy = await admin.agent.get(`/api/families/family-a/media/${mediaId}/content?size=thumb`).expect(200);
  assert.equal((await sharp(legacy.body).metadata()).width, 640);
  await db.collection('media').updateOne({ id: mediaId }, { $set: { thumbnailKey: stored.thumbnailKey } });
  assert.equal((await db.collection('persons').findOne({ id: 'a-child' })).photoId, result.body.media.id);
  await send(admin, 'delete', `/api/families/family-a/media/${mediaId}`).expect(200);
  assert.equal(blobs.size, 0);
});

test('membership revocation takes effect on an already authenticated session', async () => {
  const viewer = await login('viewer-a'); const admin = await login();
  await viewer.agent.get('/api/families/family-a/tree').expect(200);
  await send(admin, 'delete', '/api/families/family-a/members/membership-viewer-a').expect(200);
  await viewer.agent.get('/api/families/family-a/tree').expect(404);
  assert.equal((await viewer.agent.get('/api/families').expect(200)).body.families.length, 0);
});

test('last family administrator cannot be removed or downgraded', async () => {
  const admin = await login();
  await send(admin, 'delete', '/api/families/family-a/members/membership-admin-a').expect(409);
  await send(admin, 'patch', '/api/families/family-a/members/membership-admin-a', { role: 'viewer' }).expect(409);
});

test('invitation token is hashed, one-time and grants exactly its family and role', async () => {
  const admin = await login();
  const result = await send(admin, 'post', '/api/families/family-a/invitations', { email: 'new@example.test', role: 'viewer' }).expect(201);
  const stored = await db.collection('invitations').findOne({ id: result.body.invitation.id });
  assert.notEqual(stored.tokenHash, result.body.token);
  const newcomer = request.agent(app);
  const accepted = await newcomer.post('/api/auth/accept-invitation').set('Origin', origin).send({ token: result.body.token, name: 'Nouvelle personne', password }).expect(201);
  assert.equal(accepted.body.user.isPlatformAdmin, false);
  const families = await newcomer.get('/api/families').expect(200);
  assert.deepEqual(families.body.families.map(family => [family.id, family.role]), [['family-a', 'viewer']]);
  await request(app).post('/api/auth/accept-invitation').set('Origin', origin).send({ token: result.body.token, name: 'Répétition', password }).expect(410);
});

test('invitation cannot take over an existing user by resetting their password', async () => {
  const admin = await login();
  const result = await send(admin, 'post', '/api/families/family-a/invitations', { email: 'returning-a@example.test', role: 'viewer' }).expect(201);
  await request(app).post('/api/auth/accept-invitation').set('Origin', origin).send({ token: result.body.token, name: 'Intrus', password: 'Attacker-Password-12345' }).expect(401);
  assert.equal(await db.collection('memberships').countDocuments({ familyId: 'family-a', userId: 'returning-a' }), 0);
  await login('returning-a');
});

test('ordinary accounts cannot be invited or attached to the other family, even with its token', async () => {
  const admin = await login();
  await send(admin, 'post', '/api/families/family-a/invitations', { email: 'central@example.test', role: 'admin' }).expect(409);
  await send(admin, 'post', '/api/families/family-a/invitations', { email: 'viewer-b@example.test', role: 'viewer' }).expect(409);
  const raw = token();
  await db.collection('invitations').insertOne({ id: 'legacy-invite', familyId: 'family-a', email: 'viewer-b@example.test', role: 'viewer', tokenHash: digest(raw), usedAt: null, expiresAt: new Date(Date.now() + 3600000) });
  await request(app).post('/api/auth/accept-invitation').set('Origin', origin).send({ token: raw, name: 'Viewer B', password }).expect(409);
  assert.equal(await db.collection('memberships').countDocuments({ familyId: 'family-a', userId: 'viewer-b' }), 0);
});

test('a stray second membership cannot override an ordinary account’s single-family scope', async () => {
  await db.collection('memberships').insertOne({ id: 'stray-membership', familyId: 'family-b', userId: 'viewer-a', role: 'admin' });
  const viewer = await login('viewer-a');
  const families = await viewer.agent.get('/api/families').expect(200);
  assert.deepEqual(families.body.families.map(family => family.id), ['family-a']);
  await viewer.agent.get('/api/families/family-b/tree').expect(404);
});

test('logout invalidates the server session immediately', async () => {
  const viewer = await login('viewer-a');
  await send(viewer, 'post', '/api/auth/logout', {}).expect(200);
  await viewer.agent.get('/api/auth/session').expect(401);
  assert.equal(await db.collection('sessions').countDocuments({ userId: 'viewer-a' }), 0);
});
