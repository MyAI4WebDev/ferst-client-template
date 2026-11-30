import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
// The Pages Function ships to every site (functions/ is template-owned); these steps drive it
// with sample requests and a stand-in for the members service: no network, no browser.
import { membersRequest, onRequest } from '../../functions/ferst-api/[[path]].ts';

const { Given, When, Then, Before } = createBdd();

let sent: Record<string, string> = {};
let sentUrl = '';
let sentInit: RequestInit = {};
let answer: Response | null = null;
let serviceAnswer: Response = new Response(null, { status: 204 });

Before(() => {
  sent = {};
  sentUrl = '';
  sentInit = {};
  answer = null;
  serviceAnswer = new Response(null, { status: 204 });
});

const header = (name: string) => new Headers(sentInit.headers).get(name);

async function ask(host: string, method: string, path: string) {
  const request = new Request(`https://${host}${path}`, {
    method,
    headers: sent,
    ...(method === 'GET' || method === 'HEAD' ? {} : { body: '{}', duplex: 'half' }),
  } as RequestInit);
  ({ url: sentUrl, init: sentInit } = membersRequest(request, {}));
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    expect(url).toBe(sentUrl);
    expect(init.redirect).toBe(sentInit.redirect);
    return serviceAnswer;
  }) as typeof fetch;
  try {
    answer = await onRequest({ request, env: {} });
  } finally {
    globalThis.fetch = realFetch;
  }
}

Given("the visitor's address is {string}", async ({}, ip: string) => {
  sent['CF-Connecting-IP'] = ip;
});

Given('the browser claims the site is {string} and the visitor is {string}', async ({}, host: string, ip: string) => {
  sent['X-Forwarded-Host'] = host;
  sent['X-Forwarded-For'] = ip;
});

Given('the browser sends the cookie {string}', async ({}, cookie: string) => {
  sent.Cookie = cookie;
});

Given("the browser's origin is {string}", async ({}, origin: string) => {
  sent.Origin = origin;
});

Given('the service answers {int} with the cookie {string}', async ({}, status: number, cookie: string) => {
  serviceAnswer = new Response('{}', { status, headers: { 'Set-Cookie': cookie, 'Content-Type': 'application/json' } });
});

When('the site {string} is asked for {string}', async ({}, host: string, path: string) => {
  await ask(host, 'GET', path);
});

When('the site {string} is sent {string} {string}', async ({}, host: string, method: string, path: string) => {
  await ask(host, method, path);
});

Then('the request goes to {string}', async ({}, url: string) => {
  expect(sentUrl).toBe(url);
});

Then('the request goes to the host {string}', async ({}, host: string) => {
  expect(new URL(sentUrl).host).toBe(host);
});

Then('the service is told the site is {string}', async ({}, host: string) => {
  expect(header('X-Forwarded-Host')).toBe(host);
});

Then('the service is told the visitor is {string}', async ({}, ip: string) => {
  expect(header('X-Forwarded-For')).toBe(ip);
});

Then('the service receives the cookie {string}', async ({}, cookie: string) => {
  expect(header('Cookie')).toBe(cookie);
});

Then('the service receives the origin {string}', async ({}, origin: string) => {
  expect(header('Origin')).toBe(origin);
  expect(sentInit.method).toBe('POST');
  expect(sentInit.body).not.toBeNull();
});

Then('the origin matches the site the service is told about', async () => {
  // The members service refuses a change unless Origin is https://<X-Forwarded-Host>.
  expect(header('Origin')).toBe(`https://${header('X-Forwarded-Host')}`);
});

Then('the visitor gets {int} with the cookie {string}', async ({}, status: number, cookie: string) => {
  expect(answer?.status).toBe(status);
  expect(answer?.headers.get('Set-Cookie')).toBe(cookie);
});

Then('redirects are not followed', async () => {
  expect(sentInit.redirect).toBe('manual');
});
