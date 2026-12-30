const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body || {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body || '{}');
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const hpConfirm = typeof body.hp_confirm === 'string' ? body.hp_confirm.trim() : '';

  if (hpConfirm) {
    return res.status(200).json({ ok: true });
  }

  if (!EMAIL_REGEX.test(email) || email.length > 200) {
    return res.status(400).json({ error: 'A valid email is required' });
  }

  const apiKey = process.env.SENDGRID_API_KEY;
  if (apiKey) {
    try {
      const sgMail = (await import('@sendgrid/mail')).default;
      sgMail.setApiKey(apiKey);
      await sgMail.send({
        to: 'willem@relivo.io',
        from: 'noreply@relivo.io',
        replyTo: email,
        subject: `Newsletter signup: ${email}`,
        text: `New newsletter subscriber: ${email}`,
      });
    } catch (error) {
      console.error('Newsletter signup email failed:', { email, error });
      return res.status(502).json({ error: 'Failed to record signup' });
    }
  } else {
    console.log(JSON.stringify({ type: 'newsletter_signup', email, ts: new Date().toISOString() }));
  }

  return res.status(200).json({ ok: true });
}
