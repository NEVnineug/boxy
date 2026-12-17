/* BOXY site configuration.
 *
 * leadEndpoint — URL that receives every form (callback, quick order, checkout, wholesale,
 *   custom production, franchise, feedback) as a JSON POST (Content-Type: text/plain).
 *   Ready-made receiver: integrations/google-apps-script.gs (Google Sheet + e-mail notification).
 *   Leave empty to fall back to `leadFallback`.
 * leadFallback — 'mailto': opens the visitor's mail app with the request pre-filled to leadEmail,
 *   so no request is lost even without a backend. 'none': only shows the success message.
 */
window.BOXY_CONFIG = {
  leadEndpoint: '',
  leadFallback: 'mailto',
  leadEmail: 'shopkarton@gmail.com',
  minOrder: 400,
  imgHost: 'https://boxy.ua',
};
