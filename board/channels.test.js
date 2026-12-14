import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyDomain, connectSources, siteOf } from './channels.js';

test('social domains land on the right channel', () => {
  assert.equal(classifyDomain('www.linkedin.com').id, 'linkedin');
  assert.equal(classifyDomain('l.instagram.com').id, 'instagram');
  assert.equal(classifyDomain('lm.facebook.com').id, 'facebook');
  assert.equal(classifyDomain('t.co').id, 'x');
  assert.equal(classifyDomain('youtu.be').id, 'youtube');
  assert.equal(classifyDomain('$direct').id, 'direct');
  assert.equal(classifyDomain('www.google.com').id, 'search');
  assert.equal(classifyDomain('mail.google.com').id, 'events');
  assert.equal(classifyDomain('notlinkedin.com').id, 'events');
  assert.equal(classifyDomain('mobile.x.com').id, 'x');
  assert.equal(classifyDomain('resourcingtomorrow.com').kind, 'events');
  assert.equal(siteOf('events.relivo.app'), 'product');
  assert.equal(siteOf('relivo.io'), 'marketing');
});

test('facebook product traffic stays separate from marketing visits', () => {
  const { rows, improve } = connectSources({
    pageviews: [
      { host: 'relivo.io', domain: 'www.facebook.com', views: 2 },
      { host: 'events.relivo.app', domain: 'facebook.com', views: 1230 },
      { host: 'events.relivo.app', domain: 'lm.facebook.com', views: 542 },
      { host: 'relivo.io', domain: 'www.linkedin.com', views: 6 },
    ],
    demos: [{ domain: '$direct', views: 1 }],
  });

  const facebook = rows.find((row) => row.id === 'facebook');
  assert.equal(facebook.marketing, 2);
  assert.equal(facebook.product, 1772);
  assert.equal(facebook.demos, 0);
  assert.match(improve, /Facebook/);
  assert.match(improve, /TikTok/);
});
