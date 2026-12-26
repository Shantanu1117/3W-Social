import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/social_app_test_suite';
process.env.NODE_ENV = 'test';
env.nodeEnv = 'test';
env.cloudinaryCloudName = '';
env.cloudinaryApiKey = '';
env.cloudinaryApiSecret = '';

let server;
let baseUrl;
let tokenA;
let userA;
let tokenB;
let userB;
let textPostId;
let imagePostId;
let combinedPostId;
let commentId;
let pollPostId;
let pollOptionId;
let conversationId;

const request = async (path, { method = 'GET', body = null, token = null, headers = {} } = {}) => {
  const finalHeaders = { ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== null) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: finalHeaders,
    body: payload
  });
  const data = await response.json();
  return { status: response.status, data };
};

before(async () => {
  await connectDatabase(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();
  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

describe('3W Social Full-Stack API Audit Suite', () => {
  it('reports healthy server and database connection', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.database, 'connected');
  });

  it('registers two users with hashed passwords and blocks duplicates', async () => {
    const resA = await request('/auth/signup', {
      method: 'POST',
      body: { username: 'alex_dev', email: 'alex@example.com', password: 'StrongPassword123!' }
    });
    assert.equal(resA.status, 201);
    assert.equal(resA.data.user.password, undefined);
    const stored = await User.findById(resA.data.user.id).select('+password').lean();
    assert.ok(stored.password.startsWith('$2'));
    tokenA = resA.data.token;
    userA = resA.data.user;

    const dupEmail = await request('/auth/signup', {
      method: 'POST',
      body: { username: 'alex_other', email: 'alex@example.com', password: 'Password123!' }
    });
    assert.equal(dupEmail.status, 409);

    const dupUser = await request('/auth/signup', {
      method: 'POST',
      body: { username: 'ALEX_DEV', email: 'alex2@example.com', password: 'Password123!' }
    });
    assert.equal(dupUser.status, 409);

    const resB = await request('/auth/signup', {
      method: 'POST',
      body: { username: 'maya_design', email: 'maya@example.com', password: 'MayaPassword123!' }
    });
    assert.equal(resB.status, 201);
    tokenB = resB.data.token;
    userB = resB.data.user;
  });

  it('verifies login, bad password rejection, and /auth/me protection', async () => {
    const bad = await request('/auth/login', {
      method: 'POST',
      body: { email: 'alex@example.com', password: 'WrongPassword!' }
    });
    assert.equal(bad.status, 401);

    const good = await request('/auth/login', {
      method: 'POST',
      body: { email: 'alex@example.com', password: 'StrongPassword123!' }
    });
    assert.equal(good.status, 200);
    assert.equal(good.data.user.password, undefined);

    const unauth = await request('/auth/me');
    assert.equal(unauth.status, 401);

    const me = await request('/auth/me', { token: tokenA });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.id, userA.id);
  });

  it('validates post creation and creates text, image URL, combined, and poll posts', async () => {
    const unauth = await request('/posts', { method: 'POST', body: { text: 'No token' } });
    assert.equal(unauth.status, 401);

    const empty = await request('/posts', { method: 'POST', token: tokenA, body: { text: '   ' } });
    assert.equal(empty.status, 400);

    const badUrl = await request('/posts', {
      method: 'POST',
      token: tokenA,
      body: { imageUrl: 'javascript:alert(1)' }
    });
    assert.equal(badUrl.status, 400);

    const p1 = await request('/posts', {
      method: 'POST',
      token: tokenA,
      body: { text: 'Launching #3WSocial today!', feeling: 'Excited' }
    });
    assert.equal(p1.status, 201);
    assert.deepEqual(p1.data.post.hashtags, ['3wsocial']);
    textPostId = p1.data.post.id;

    const p2 = await request('/posts', {
      method: 'POST',
      token: tokenB,
      body: { imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800' }
    });
    assert.equal(p2.status, 201);
    imagePostId = p2.data.post.id;

    const p3 = await request('/posts', {
      method: 'POST',
      token: tokenA,
      body: {
        text: 'Clean workspace #Dev',
        imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800'
      }
    });
    assert.equal(p3.status, 201);
    combinedPostId = p3.data.post.id;

    const p4 = await request('/posts', {
      method: 'POST',
      token: tokenA,
      body: {
        text: 'Best stack?',
        poll: { question: 'Pick one', options: ['React', 'Node'] }
      }
    });
    assert.equal(p4.status, 201);
    pollPostId = p4.data.post.id;
    pollOptionId = p4.data.post.poll.options[0].id;
  });

  it('supports editing posts, voting in polls, likes, bookmarks, comments, replies, and comment deletion', async () => {
    const crossEdit = await request(`/posts/${textPostId}`, {
      method: 'PATCH',
      token: tokenB,
      body: { text: 'Hacked' }
    });
    assert.equal(crossEdit.status, 403);

    const edited = await request(`/posts/${textPostId}`, {
      method: 'PATCH',
      token: tokenA,
      body: { text: 'Launching #3WSocial v2!' }
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.post.text, 'Launching #3WSocial v2!');

    const vote = await request(`/posts/${pollPostId}/poll/vote`, {
      method: 'POST',
      token: tokenB,
      body: { optionId: pollOptionId }
    });
    assert.equal(vote.status, 200);
    assert.equal(vote.data.post.poll.totalVotes, 1);

    const concurrent = await Promise.all([
      request(`/posts/${combinedPostId}/like`, { method: 'POST', token: tokenB }),
      request(`/posts/${combinedPostId}/like`, { method: 'POST', token: tokenB })
    ]);
    assert.ok(concurrent.every((r) => r.status === 200));

    const bm = await request(`/posts/${textPostId}/bookmark`, { method: 'POST', token: tokenB });
    assert.equal(bm.status, 200);
    assert.equal(bm.data.bookmarked, true);

    const comment = await request(`/posts/${textPostId}/comments`, {
      method: 'POST',
      token: tokenB,
      body: { text: 'Awesome release!' }
    });
    assert.equal(comment.status, 201);
    commentId = comment.data.comment.id;

    const reply = await request(`/posts/${textPostId}/comments/${commentId}/replies`, {
      method: 'POST',
      token: tokenA,
      body: { text: 'Thank you!' }
    });
    assert.equal(reply.status, 201);
    assert.equal(reply.data.commentsCount, 2);

    const delBad = await request(`/posts/${textPostId}/comments/invalid-id`, {
      method: 'DELETE',
      token: tokenB
    });
    assert.equal(delBad.status, 400);

    const delComment = await request(`/posts/${textPostId}/comments/${commentId}`, {
      method: 'DELETE',
      token: tokenB
    });
    assert.equal(delComment.status, 200);
    assert.equal(delComment.data.commentsCount, 0);
  });

  it('supports profiles, website validation, privacy enforcement, follows, notifications, messages, search, and reports', async () => {
    const badSite = await request('/users/me', {
      method: 'PATCH',
      token: tokenA,
      body: { website: 'not-a-valid-url' }
    });
    assert.equal(badSite.status, 400);

    const priv = await request('/users/me', {
      method: 'PATCH',
      token: tokenA,
      body: { privacy: { profileVisibility: 'followers', allowMessages: 'followers' } }
    });
    assert.equal(priv.status, 200);

    const blockedProfile = await request(`/users/${userA.username}`);
    assert.equal(blockedProfile.data.user.isPrivate, true);

    const blockedPost = await request(`/posts/${textPostId}`);
    assert.equal(blockedPost.status, 403);

    const blockedSearch = await request('/search?q=3WSocial');
    assert.equal(blockedSearch.data.posts.length, 0);

    const blockedMsg = await request('/messages/conversations', {
      method: 'POST',
      token: tokenB,
      body: { recipientId: userA.id }
    });
    assert.equal(blockedMsg.status, 403);

    const follow = await request(`/users/${userA.id}/follow`, { method: 'POST', token: tokenB });
    assert.equal(follow.status, 200);
    assert.equal(follow.data.following, true);

    const allowedPost = await request(`/posts/${textPostId}`, { token: tokenB });
    assert.equal(allowedPost.status, 200);

    const conv = await request('/messages/conversations', {
      method: 'POST',
      token: tokenB,
      body: { recipientId: userA.id }
    });
    assert.equal(conv.status, 200);
    conversationId = conv.data.conversation.id;

    const msg = await request(`/messages/conversations/${conversationId}`, {
      method: 'POST',
      token: tokenB,
      body: { text: 'Hello Alex!' }
    });
    assert.equal(msg.status, 201);

    const notif = await request('/notifications', { token: tokenA });
    assert.equal(notif.status, 200);
    assert.ok(notif.data.notifications.length >= 2);

    const badReport = await request('/reports', {
      method: 'POST',
      token: tokenB,
      body: { targetType: 'post', targetId: new mongoose.Types.ObjectId().toString(), reason: 'Spam' }
    });
    assert.equal(badReport.status, 404);

    const okReport = await request('/reports', {
      method: 'POST',
      token: tokenB,
      body: { targetType: 'user', targetId: userA.id, reason: 'Test audit report' }
    });
    assert.equal(okReport.status, 201);
  });

  it('rejects empty/non-image uploads and handles unconfigured Cloudinary cleanly', async () => {
    const fakeForm = new FormData();
    fakeForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'fake.txt');
    const badMime = await request('/posts', { method: 'POST', token: tokenA, body: fakeForm });
    assert.equal(badMime.status, 400);

    const validPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
    ]);
    const form = new FormData();
    form.append('image', new Blob([validPng], { type: 'image/png' }), 'test.png');
    const unconf = await request('/posts', { method: 'POST', token: tokenA, body: form });
    assert.equal(unconf.status, 503);
  });

  it('enforces author-only deletion and creates expected MongoDB collections', async () => {
    const forbid = await request(`/posts/${textPostId}`, { method: 'DELETE', token: tokenB });
    assert.equal(forbid.status, 403);

    const del = await request(`/posts/${imagePostId}`, { method: 'DELETE', token: tokenB });
    assert.equal(del.status, 200);

    const cols = (await mongoose.connection.db.listCollections().toArray()).map((c) => c.name).sort();
    assert.deepEqual(cols, ['conversations', 'messages', 'notifications', 'posts', 'reports', 'stories', 'users']);
  });
});
