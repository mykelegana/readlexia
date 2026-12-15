import { BREVO_ENDPOINT, BrevoMailSender, FetchFn } from './brevo.mail-sender';

describe('BrevoMailSender', () => {
  const options = { apiKey: 'test-key', fromEmail: 'noreply@example.com', fromName: 'Readlexia' };

  it('posts the message to the Brevo transactional email API', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchFn: FetchFn = (url, init) => {
      calls.push({ url, init });
      return Promise.resolve(new Response('{"messageId":"1"}', { status: 201 }));
    };
    await new BrevoMailSender(options, fetchFn).send({
      to: 'reader@example.com',
      subject: 'Hi',
      text: 'Code 123456',
    });

    expect(calls).toHaveLength(1);
    const call = calls[0];
    expect(call?.url).toBe(BREVO_ENDPOINT);
    expect(call?.init.method).toBe('POST');
    expect(call?.init.headers).toMatchObject({
      'api-key': 'test-key',
      'content-type': 'application/json',
    });
    const body = call?.init.body;
    expect(typeof body).toBe('string');
    expect(JSON.parse(typeof body === 'string' ? body : '{}')).toEqual({
      sender: { email: 'noreply@example.com', name: 'Readlexia' },
      to: [{ email: 'reader@example.com' }],
      subject: 'Hi',
      textContent: 'Code 123456',
    });
  });

  it('throws on a non-2xx response without exposing the recipient', async () => {
    const fetchFn: FetchFn = () => Promise.resolve(new Response('unauthorized', { status: 401 }));
    const sending = new BrevoMailSender(options, fetchFn).send({
      to: 'reader@example.com',
      subject: 'Hi',
      text: 'x',
    });
    await expect(sending).rejects.toThrow('Brevo rejected the email (HTTP 401)');
    await expect(sending).rejects.not.toThrow(/reader@example\.com/);
  });
});
