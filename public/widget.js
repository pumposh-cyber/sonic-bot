(function () {
  if (document.getElementById('sonicwall-support-iframe')) return;

  var iframe = document.createElement('iframe');
  iframe.id = 'sonicwall-support-iframe';
  iframe.src = (window.__SONICWALL_WIDGET_BASE__ || 'https://your-deployed-domain.vercel.app') + '/widget';
  iframe.style.cssText = [
    'position:fixed',
    'bottom:0',
    'right:0',
    'width:360px',
    'height:560px',
    'border:none',
    'z-index:99999',
    'background:transparent',
  ].join(';');
  iframe.setAttribute('allowtransparency', 'true');
  document.body.appendChild(iframe);
})();
