import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

test('declares language, viewport, and color scheme', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /name="color-scheme" content="light dark"/);
});

test('has exactly one h1', () => {
  assert.equal(html.match(/<h1[\s>]/g).length, 1);
});

test('does not publish a phone number', () => {
  assert.doesNotMatch(html, /\d{3}[-. )]\d{3}[-. ]\d{4}/);
});

test('every local asset referenced exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    assert.ok(existsSync(new URL(ref, root)), `missing ${ref}`);
  }
});

test('every in-page anchor has a target', () => {
  const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  for (const id of anchors) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
});

test('external links use https', () => {
  const links = [...html.matchAll(/href="(http[^"]*)"/g)].map((m) => m[1]);
  assert.ok(links.length > 0);
  for (const link of links) assert.ok(link.startsWith('https://'), link);
});

test('personal projects appear before experience and impact', () => {
  const projects = html.indexOf('id="projects-heading"');
  assert.ok(projects > 0);
  assert.ok(projects < html.indexOf('id="impact-heading"'));
  assert.ok(projects < html.indexOf('id="experience-heading"'));
});

test('every project card has a sized icon and an https link', () => {
  const cards = [...html.matchAll(/<li class="project"[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.equal(cards.length, 4);
  for (const card of cards) {
    assert.match(card, /<img [^>]*src="assets\/projects\/[a-z]+\.webp"[^>]*width="64"[^>]*height="64"/);
    assert.match(card, /<a [^>]*href="https:\/\/[^"]+"/);
  }
});

test('copy uses no em or en dashes', () => {
  assert.doesNotMatch(html, /[–—]/);
});

test('JSON-LD is valid JSON', () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(block);
  assert.equal(JSON.parse(block[1]).name, 'Jason Lotito');
});
