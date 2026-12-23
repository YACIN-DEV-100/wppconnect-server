import http from 'http';
import { AddressInfo } from 'net';

import { callWebHook } from '../../util/functions';

jest.mock('../../config/env', () => ({
  config: { wppWebhookSecret: 'secret-de-test' },
}));

// Un vocal envoyé au bot n'arrivait jamais jusqu'à lui (23/12/2026).
describe('Webhook : vocaux', () => {
  let server: http.Server;
  let received: { body: any; signature: unknown }[];
  let client: any;
  const req: any = {
    serverOptions: {
      webhook: { autoDownload: true, readMessage: true, ignore: [] },
      mapper: { enable: false },
    },
    logger: { warn: jest.fn(), error: jest.fn() },
  };
  const wait = () => new Promise((r) => setTimeout(r, 200));

  beforeAll((done) => {
    server = http.createServer((q, res) => {
      let raw = '';
      q.on('data', (c) => (raw += c));
      q.on('end', () => {
        received.push({
          body: JSON.parse(raw),
          signature: q.headers['x-webhook-signature'],
        });
        res.end('{}');
      });
    });
    server.listen(0, '127.0.0.1', done);
  });
  afterAll((done) => {
    server.closeAllConnections();
    server.close(done);
  });
  beforeEach(() => {
    received = [];
    client = {
      session: 'S',
      config: {
        webhook: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`,
      },
      decryptFile: jest.fn().mockResolvedValue(Buffer.from('media')),
      sendSeen: jest.fn(),
    };
  });

  it.each(['ptt', 'audio'])(
    '%s : signalé au bot, sans le contenu, et laissé non lu',
    async (type) => {
      await callWebHook(client, req, 'onmessage', {
        from: '25377000111@c.us',
        type,
        mimetype: 'audio/ogg',
        body: 'AUDIO',
        fromMe: false,
      });
      await wait();
      expect(received).toHaveLength(1);
      expect(received[0].signature).toMatch(/^[0-9a-f]{64}$/);
      expect(received[0].body).toMatchObject({
        event: 'onmessage',
        from: '25377000111@c.us',
        type,
      });
      expect(JSON.stringify(received[0].body)).not.toContain('AUDIO');
      expect(client.decryptFile).not.toHaveBeenCalled();
      expect(client.sendSeen).not.toHaveBeenCalled();
    }
  );

  it('image : inchangé (contenu envoyé, message marqué lu)', async () => {
    await callWebHook(client, req, 'onmessage', {
      from: '25377000111@c.us',
      type: 'image',
      mimetype: 'image/jpeg',
      fromMe: false,
    });
    await wait();
    expect(received[0].body.body).toBe(Buffer.from('media').toString('base64'));
    expect(client.sendSeen).toHaveBeenCalledTimes(1);
  });

  it('vidéo et vocal envoyé par le bot : toujours ignorés', async () => {
    await callWebHook(client, req, 'onmessage', {
      from: 'a@c.us',
      type: 'video',
    });
    await callWebHook(client, req, 'onmessage', {
      from: 'a@c.us',
      type: 'ptt',
      fromMe: true,
    });
    await wait();
    expect(received).toHaveLength(0);
  });
});
