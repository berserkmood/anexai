/*
 * Widget de la demo de Anexai: una burbuja abajo a la derecha que abre un chat
 * al estilo WhatsApp con el agente de una clínica ficticia.
 *
 * Sin dependencias. Para usarlo en la web, una de dos:
 *   - Subir este fichero y añadir antes de </body>:
 *       <script src="/anexai-demo-widget.js" defer></script>
 *   - O pegarlo entero dentro de <script> ... </script> antes de </body>.
 *
 * Para cambiar a qué servidor llama (por ejemplo, para probar en local):
 *   <script>window.ANEXAI_DEMO_API = 'http://localhost:3000/demo/chat';</script>
 * antes de cargar el widget.
 */
(function () {
  'use strict';
  if (window.__anexaiDemoLoaded) return;
  window.__anexaiDemoLoaded = true;

  var API_URL = window.ANEXAI_DEMO_API || 'https://agente-ai.anexai.es/demo/chat';
  var MAX_CHARS = 300;
  var SESSION_TTL_MS = 30 * 60 * 1000; // como el servidor
  // El mismo saludo que DEMO_GREETING en src/demo/demoClinic.ts.
  var GREETING = '¡Hola! Soy el asistente de Clínica Dental Anaga. Puedo darle cita, cambiarla o cancelarla, y resolver dudas sobre la clínica. ¿En qué le puedo ayudar?';
  var NOTICE = 'Demo con una clínica ficticia: no se reserva ninguna cita real. No introduzca datos personales reales.';

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
    '.bubble{position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:#25d366;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:2147483000;transition:transform .15s}',
    '.bubble:hover{transform:scale(1.06)}',
    '.bubble:focus-visible{outline:3px solid #128c7e;outline-offset:3px}',
    '.bubble svg{width:30px;height:30px}',
    '.badge{position:absolute;top:-4px;right:-4px;background:#ff3b30;color:#fff;font-size:12px;font-weight:700;min-width:20px;height:20px;border-radius:10px;display:flex;align-items:center;justify-content:center;padding:0 5px}',
    '.panel{position:fixed;right:20px;bottom:92px;width:370px;height:560px;max-height:calc(100vh - 112px);background:#efeae2;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;z-index:2147483000}',
    '.panel.open{display:flex}',
    '.header{background:#075e54;color:#fff;display:flex;align-items:center;gap:10px;padding:10px 12px}',
    '.avatar{width:38px;height:38px;border-radius:50%;background:#fff;color:#075e54;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;flex:none}',
    '.title{flex:1;min-width:0}',
    '.title b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.title span{font-size:12px;opacity:.85}',
    '.close{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:6px}',
    '.close:focus-visible{outline:2px solid #fff}',
    '.notice{background:#fff3c4;color:#5b4a00;font-size:12.5px;line-height:1.35;text-align:center;padding:7px 12px;border-bottom:1px solid #f0e2a0}',
    '.messages{flex:1;overflow-y:auto;padding:12px 10px;display:flex;flex-direction:column;gap:6px}',
    '.msg{max-width:82%;padding:7px 10px 18px;border-radius:8px;font-size:14.5px;line-height:1.4;color:#111b21;position:relative;word-wrap:break-word;white-space:pre-wrap;box-shadow:0 1px 1px rgba(0,0,0,.08)}',
    '.msg.in{background:#fff;align-self:flex-start;border-top-left-radius:2px}',
    '.msg.out{background:#d9fdd3;align-self:flex-end;border-top-right-radius:2px}',
    '.msg.system{background:#e1f2fb;color:#1c3b4a;align-self:center;text-align:center;font-size:13px;padding:7px 10px;max-width:92%}',
    '.time{position:absolute;right:8px;bottom:3px;font-size:10.5px;color:#667781}',
    '.typing{align-self:flex-start;background:#fff;border-radius:8px;padding:10px 14px;display:none;gap:4px;box-shadow:0 1px 1px rgba(0,0,0,.08)}',
    '.typing.on{display:flex}',
    '.typing i{width:7px;height:7px;border-radius:50%;background:#8696a0;animation:blink 1.2s infinite}',
    '.typing i:nth-child(2){animation-delay:.2s}.typing i:nth-child(3){animation-delay:.4s}',
    '@keyframes blink{0%,80%,100%{opacity:.3}40%{opacity:1}}',
    '.composer{display:flex;align-items:flex-end;gap:8px;padding:8px;background:#f0f2f5}',
    '.field{flex:1;background:#fff;border-radius:20px;padding:8px 14px;display:flex;flex-direction:column}',
    'textarea{border:0;outline:0;resize:none;font-size:14.5px;line-height:1.35;max-height:90px;background:transparent;color:#111b21;width:100%}',
    '.count{font-size:10.5px;color:#8696a0;text-align:right;display:none}',
    '.count.on{display:block}',
    '.send{width:42px;height:42px;border-radius:50%;border:0;background:#00a884;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}',
    '.send:disabled{background:#b3c7c0;cursor:default}',
    '.send svg{width:20px;height:20px}',
    '.footer{font-size:11px;color:#667781;text-align:center;padding:0 8px 7px;background:#f0f2f5}',
    '.footer a{color:#00a884}',
    '@media (max-width:480px){.panel{right:0;bottom:0;width:100%;height:100%;max-height:100%;border-radius:0}.bubble.hidden{display:none}}',
  ].join('');

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>';

  function newSessionId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'web-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Negrita de WhatsApp (*así*) y cursiva (_así_), sobre texto ya escapado.
  function format(text) {
    return escapeHtml(text)
      .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
      .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, '$1<em>$2</em>');
  }

  function clock() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  var host = document.createElement('div');
  host.id = 'anexai-demo-widget';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' + CSS + '</style>' +
    '<button class="bubble" type="button" aria-label="Abrir la demo del asistente" aria-expanded="false">' + ICON_CHAT + '<span class="badge">1</span></button>' +
    '<section class="panel" role="dialog" aria-label="Demo del asistente de Clínica Dental Anaga">' +
      '<header class="header"><div class="avatar" aria-hidden="true">CA</div>' +
        '<div class="title"><b>Clínica Dental Anaga</b><span>Asistente virtual · demo de Anexai</span></div>' +
        '<button class="close" type="button" aria-label="Cerrar">×</button></header>' +
      '<div class="notice">' + NOTICE + '</div>' +
      '<div class="messages" aria-live="polite"></div>' +
      '<form class="composer"><div class="field">' +
        '<textarea rows="1" maxlength="' + MAX_CHARS + '" placeholder="Escriba un mensaje" aria-label="Mensaje"></textarea>' +
        '<div class="count"></div></div>' +
        '<button class="send" type="submit" aria-label="Enviar" disabled>' + ICON_SEND + '</button></form>' +
      '<div class="footer">Hecho con <a href="https://anexai.es" target="_blank" rel="noopener">Anexai</a></div>' +
    '</section>';

  var bubble = root.querySelector('.bubble');
  var badge = root.querySelector('.badge');
  var panel = root.querySelector('.panel');
  var closeBtn = root.querySelector('.close');
  var list = root.querySelector('.messages');
  var form = root.querySelector('.composer');
  var input = root.querySelector('textarea');
  var count = root.querySelector('.count');
  var send = root.querySelector('.send');

  var typing = document.createElement('div');
  typing.className = 'typing';
  typing.setAttribute('aria-label', 'Escribiendo');
  typing.innerHTML = '<i></i><i></i><i></i>';

  var sessionId = null;
  var lastActivity = 0;
  var waiting = false;
  var closed = false; // a limit was reached: no more messages

  function addMessage(kind, text) {
    var el = document.createElement('div');
    el.className = 'msg ' + kind;
    el.innerHTML = format(text) + (kind === 'system' ? '' : '<span class="time">' + clock() + '</span>');
    list.insertBefore(el, typing);
    list.scrollTop = list.scrollHeight;
  }

  // Like on WhatsApp, a long answer arrives in a few messages.
  function addReply(text) {
    var parts = text.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (parts.length > 3) parts = [parts.slice(0, parts.length - 2).join('\n\n')].concat(parts.slice(-2));
    parts.forEach(function (p) { addMessage('in', p); });
  }

  function startConversation() {
    sessionId = newSessionId();
    closed = false;
    list.innerHTML = '';
    list.appendChild(typing);
    addMessage('in', GREETING);
    lastActivity = Date.now();
    updateSend();
  }

  function updateSend() {
    var len = input.value.trim().length;
    send.disabled = waiting || closed || len === 0;
    var left = MAX_CHARS - input.value.length;
    count.textContent = left + ' caracteres restantes';
    count.classList.toggle('on', left <= 60);
  }

  function open() {
    // The server forgets a session after 30 minutes: start again with it.
    if (!sessionId || Date.now() - lastActivity > SESSION_TTL_MS) startConversation();
    panel.classList.add('open');
    bubble.classList.add('hidden');
    bubble.setAttribute('aria-expanded', 'true');
    badge.style.display = 'none';
    setTimeout(function () { input.focus(); }, 50);
  }

  function close() {
    panel.classList.remove('open');
    bubble.classList.remove('hidden');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.focus();
  }

  function finish(text) {
    closed = true;
    input.disabled = true;
    input.placeholder = 'La demo ha terminado';
    if (text) addMessage('system', text);
    updateSend();
  }

  function submit() {
    var text = input.value.trim();
    if (!text || waiting || closed) return;
    if (Date.now() - lastActivity > SESSION_TTL_MS) startConversation();
    addMessage('out', text);
    input.value = '';
    input.style.height = '';
    waiting = true;
    typing.classList.add('on');
    list.scrollTop = list.scrollHeight;
    updateSend();

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionId, message: text }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (r) {
        var body = r.body || {};
        var reply = body.reply || 'Vaya, no he podido responder. Inténtelo de nuevo en un momento.';
        var limit = body.limit;
        if (r.ok) {
          addReply(reply);
          if (body.remaining === 0) finish('Ha llegado al final de la demo. Si quiere verla en su clínica, escríbanos a rodrigo@anexai.es.');
        } else if (limit === 'session_messages' || limit === 'session_tokens' || limit === 'daily_messages' || limit === 'daily_tokens') {
          finish(reply);
        } else {
          addMessage('system', reply);
        }
      })
      .catch(function () {
        addMessage('system', 'No he podido conectar con la demo. Compruebe su conexión e inténtelo de nuevo.');
      })
      .then(function () {
        waiting = false;
        lastActivity = Date.now();
        typing.classList.remove('on');
        updateSend();
        if (!closed) input.focus();
      });
  }

  bubble.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) close();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  });
  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 90) + 'px';
    updateSend();
  });

  function mount() { document.body.appendChild(host); }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
