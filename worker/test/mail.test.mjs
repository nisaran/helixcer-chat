import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMimeMessage,
  extractEmailAddress,
  parseEmailAddress,
  passwordResetEmailContent,
  sendTransactionalEmail
} from '../src/mail.js';

test('extractEmailAddress supports bare and named From values', () => {
  assert.equal(extractEmailAddress('noreply@helixcer.com'), 'noreply@helixcer.com');
  assert.equal(extractEmailAddress('Helixcer Chat <noreply@helixcer.com>'), 'noreply@helixcer.com');
});

test('parseEmailAddress keeps display name when present', () => {
  assert.deepEqual(parseEmailAddress('Helixcer Chat <noreply@helixcer.com>'), {
    email: 'noreply@helixcer.com',
    name: 'Helixcer Chat'
  });
  assert.deepEqual(parseEmailAddress('noreply@helixcer.com'), {
    email: 'noreply@helixcer.com'
  });
});

test('buildMimeMessage includes text and html parts', () => {
  const message = buildMimeMessage({
    from: 'Helixcer Chat <noreply@helixcer.com>',
    to: 'owner@example.com',
    subject: 'Reset your Helixcer Chat password',
    text: 'plain body',
    html: '<p>html body</p>'
  });
  assert.match(message, /^From: Helixcer Chat <noreply@helixcer.com>\r\n/);
  assert.match(message, /To: owner@example.com\r\n/);
  assert.match(message, /Subject: Reset your Helixcer Chat password\r\n/);
  assert.match(message, /Content-Type: multipart\/alternative;/);
  assert.match(message, /plain body/);
  assert.match(message, /<p>html body<\/p>/);
});

test('passwordResetEmailContent includes the reset URL', () => {
  const content = passwordResetEmailContent('https://chat.helixcer.com/?reset=abc');
  assert.match(content.subject, /password/i);
  assert.match(content.text, /https:\/\/chat\.helixcer\.com\/\?reset=abc/);
  assert.match(content.html, /https:\/\/chat\.helixcer\.com\/\?reset=abc/);
});

test('sendTransactionalEmail prefers Cloudflare Email binding over Resend', async () => {
  const calls = [];
  const env = {
    EMAIL_FROM: 'Helixcer Chat <noreply@mail.helixcer.com>',
    RESEND_API_KEY: 're_should_not_run',
    EMAIL: {
      async send(payload) {
        calls.push(payload);
        return { messageId: 'msg_cf_1' };
      }
    }
  };

  const result = await sendTransactionalEmail(env, {
    to: 'owner@example.com',
    subject: 'Reset your Helixcer Chat password',
    text: 'plain',
    html: '<p>html</p>'
  });

  assert.equal(result.provider, 'cloudflare_email');
  assert.equal(result.messageId, 'msg_cf_1');
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].from, {
    email: 'noreply@mail.helixcer.com',
    name: 'Helixcer Chat'
  });
  assert.equal(calls[0].to, 'owner@example.com');
  assert.equal(calls[0].subject, 'Reset your Helixcer Chat password');
  assert.equal(calls[0].text, 'plain');
  assert.equal(calls[0].html, '<p>html</p>');
});

test('sendTransactionalEmail falls back to Resend without EMAIL binding', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init = {}) => {
    requests.push({ url: String(url), init });
    return new Response('{}', { status: 200 });
  };
  try {
    const result = await sendTransactionalEmail(
      {
        EMAIL_FROM: 'noreply@helixcer.com',
        RESEND_API_KEY: 're_test'
      },
      {
        to: 'owner@example.com',
        subject: 'Reset',
        text: 'plain',
        html: '<p>html</p>'
      }
    );
    assert.equal(result.provider, 'resend');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://api.resend.com/emails');
    const body = JSON.parse(requests[0].init.body);
    assert.equal(body.from, 'noreply@helixcer.com');
    assert.deepEqual(body.to, ['owner@example.com']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sendTransactionalEmail requires a configured provider', async () => {
  await assert.rejects(
    () => sendTransactionalEmail({}, { to: 'owner@example.com', subject: 'x', text: 'y' }),
    (error) => error?.code === 'email_not_configured'
  );
});
