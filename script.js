let currentMethod = 'UPI';
  let timerInterval = null;
  let qrData = '';

  // Particles
  const particlesEl = document.getElementById('particles');
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.setProperty('--dur', (8 + Math.random() * 12) + 's');
    p.style.setProperty('--delay', (Math.random() * 8) + 's');
    p.style.setProperty('--drift', (Math.random() * 100 - 50) + 'px');
    p.style.left = (Math.random() * 100) + '%';
    p.style.background = ['#7c6bff','#ff6b9d','#6bffd4'][Math.floor(Math.random()*3)];
    particlesEl.appendChild(p);
  }

  function selectMethod(el, method) {
    document.querySelectorAll('.tag').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    currentMethod = method;

    const addr = document.getElementById('payment-address');
    const label = addr.previousElementSibling;
    const currency = document.getElementById('currency');

    const config = {
      UPI:     { label: 'UPI ID / Payment Address', placeholder: 'yourname@upi', currencies: ['INR'] },
      PayPal:  { label: 'PayPal Email', placeholder: 'you@paypal.com', currencies: ['USD','EUR','GBP'] },
      Crypto:  { label: 'Wallet Address', placeholder: '0x... or bc1...', currencies: ['BTC','ETH'] },
      Bank:    { label: 'Account / IBAN Number', placeholder: 'GB29 NWBK...', currencies: ['USD','EUR','GBP','INR'] },
      Custom:  { label: 'Payment URL', placeholder: 'https://pay.example.com/...', currencies: [] },
    };

    const c = config[method];
    label.textContent = c.label;
    addr.placeholder = c.placeholder;
    addr.value = '';
  }

  function buildQRData() {
    const addr = document.getElementById('payment-address').value.trim();
    const name = document.getElementById('payee-name').value.trim() || 'Merchant';
    const amount = document.getElementById('amount').value.trim();
    const currency = document.getElementById('currency').value;
    const note = document.getElementById('note').value.trim();

    if (!addr) return null;

    let data = '';
    if (currentMethod === 'UPI') {
      data = `upi://pay?pa=${encodeURIComponent(addr)}&pn=${encodeURIComponent(name)}`;
      if (amount) data += `&am=${amount}&cu=${currency}`;
      if (note) data += `&tn=${encodeURIComponent(note)}`;
    } else if (currentMethod === 'PayPal') {
      data = `https://paypal.me/${addr.replace('@','').split('@')[0]}${amount ? '/' + amount + currency : ''}`;
    } else if (currentMethod === 'Crypto') {
      data = `bitcoin:${addr}${amount ? '?amount=' + amount : ''}`;
    } else if (currentMethod === 'Custom') {
      data = addr;
    } else {
      data = `BANK:${addr};NAME:${name};AMOUNT:${amount || '0'};CURRENCY:${currency};NOTE:${note}`;
    }

    return { data, name, amount, currency, note };
  }

  function generateQR() {
    const result = buildQRData();
    if (!result) {
      shakeForm();
      return;
    }

    const { data, name, amount, currency } = result;
    qrData = data;

    // Clear previous QR
    const container = document.getElementById('qrcode-container');
    container.innerHTML = '';
    // Re-add decorations
    container.innerHTML = '<div class="qr-frame"></div><div class="scan-line" id="scan-line"></div>';

    // Generate QR
    const qrDiv = document.createElement('div');
    container.appendChild(qrDiv);

    new QRCode(qrDiv, {
      text: data,
      width: 220,
      height: 220,
      colorDark: '#1c1c28',
      colorLight: '#f0f0f8',
      correctLevel: QRCode.CorrectLevel.H,
    });

    // Show QR, hide placeholder
    document.getElementById('qr-placeholder').style.display = 'none';
    container.style.display = 'block';

    // Meta
    const currencySymbols = { INR:'₹', USD:'$', EUR:'€', GBP:'£', BTC:'₿', ETH:'Ξ' };
    const sym = currencySymbols[currency] || '';
    document.getElementById('display-amount').textContent = amount ? `${sym}${parseFloat(amount).toLocaleString()}` : '—';
    document.getElementById('display-payee').textContent = name;
    document.getElementById('display-method').textContent = currentMethod;
    document.getElementById('payment-meta').style.display = 'block';

    // Timer
    startTimer();
  }

  function shakeForm() {
    const fs = document.querySelector('.form-section');
    fs.style.animation = 'none';
    fs.offsetHeight;
    fs.style.animation = 'shake 0.4s ease';
  }

  const shakeStyle = document.createElement('style');
  shakeStyle.textContent = `@keyframes shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-6px)} 40%,80%{transform:translateX(6px)} }`;
  document.head.appendChild(shakeStyle);

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    const expirySeconds = parseInt(document.getElementById('expiry').value);
    if (!expirySeconds) {
      document.getElementById('timer-ring').style.display = 'none';
      return;
    }

    const timerRing = document.getElementById('timer-ring');
    timerRing.style.display = 'flex';

    let remaining = expirySeconds;
    const circumference = 138;
    const progress = document.getElementById('timer-progress');
    const timerText = document.getElementById('timer-text');

    function updateTimer() {
      const ratio = remaining / expirySeconds;
      progress.style.strokeDashoffset = circumference * (1 - ratio);
      progress.style.stroke = ratio > 0.5 ? '#6bffd4' : ratio > 0.25 ? '#ffd96b' : '#ff6b9d';
      
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      timerText.textContent = mins > 0 ? `${mins}m` : `${secs}s`;
      timerText.style.color = ratio > 0.5 ? '#6bffd4' : ratio > 0.25 ? '#ffd96b' : '#ff6b9d';

      if (remaining <= 0) {
        clearInterval(timerInterval);
        showExpired();
      }
      remaining--;
    }

    updateTimer();
    timerInterval = setInterval(updateTimer, 1000);
  }

  function showExpired() {
    document.getElementById('qrcode-container').style.opacity = '0.3';
    document.getElementById('qrcode-container').style.filter = 'grayscale(1)';
    document.getElementById('scan-line').style.display = 'none';
    document.getElementById('timer-text').textContent = '✗';
    document.getElementById('timer-text').style.color = '#ff6b9d';

    // Show a small banner
    const banner = document.createElement('div');
    banner.style.cssText = 'margin-top:12px;padding:8px 16px;background:rgba(255,107,157,0.1);border:1px solid rgba(255,107,157,0.3);border-radius:8px;font-family:"DM Mono",monospace;font-size:12px;color:#ff6b9d;text-align:center;';
    banner.textContent = 'QR code expired — generate a new one';
    document.getElementById('payment-meta').appendChild(banner);
  }

  function downloadQR() {
    const canvas = document.querySelector('#qrcode-container canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'payment-qr.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('QR downloaded!');
  }

  function copyLink() {
    navigator.clipboard.writeText(qrData).then(() => showToast('Link copied!')).catch(() => showToast('Copy failed'));
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function resetAll() {
    document.getElementById('success-overlay').style.display = 'none';
    document.getElementById('qrcode-container').style.display = 'none';
    document.getElementById('qr-placeholder').style.display = 'flex';
    document.getElementById('payment-meta').style.display = 'none';
    document.getElementById('timer-ring').style.display = 'none';
    document.getElementById('payment-address').value = '';
    document.getElementById('payee-name').value = '';
    document.getElementById('amount').value = '';
    document.getElementById('note').value = '';
    if (timerInterval) clearInterval(timerInterval);
  }

  // Simulate payment received (demo only: click on QR area)
  document.getElementById('qrcode-container').addEventListener('dblclick', () => {
    const name = document.getElementById('payee-name').value || 'User';
    const amount = document.getElementById('amount').value;
    const currency = document.getElementById('currency').value;
    const sym = {'INR':'₹','USD':'$','EUR':'€','GBP':'£','BTC':'₿'}[currency] || '';
    document.getElementById('success-details').textContent = 
      `Payment of ${amount ? sym + amount : 'the amount'} from ${name} confirmed.`;
    document.getElementById('success-overlay').style.display = 'flex';
  });