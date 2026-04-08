// popup.js - Main popup logic
class TypingAutomator {
  constructor() {
    this.isTyping = false;
    this.currentText = '';
    this.keyService = new KeyVerification();
    this.init();
  }

  async init() {
    await this.checkActivation();
    this.setupEventListeners();
    await this.loadSavedSpeed();
    this.updateCharCount();
    await this.loadSavedText();
    await this.syncTypingState();
  }

  async checkActivation() {
    const isActivated = await this.keyService.isActivated();
    const machineCode = await this.keyService.getMachineCode();
    
    document.getElementById('machineCode').textContent = machineCode;
    
    if (isActivated) {
      const remainingDays = await this.keyService.getRemainingDays();
      document.getElementById('statusText').textContent = `Active (${remainingDays}d)`;
      document.getElementById('statusBadge').className = 'status-badge active';
      document.getElementById('activationSection').style.display = 'none';
      document.getElementById('mainSection').style.display = 'block';
    } else {
      document.getElementById('statusText').textContent = 'Trial';
      document.getElementById('statusBadge').className = 'status-badge trial';
      document.getElementById('activationSection').style.display = 'block';
      document.getElementById('mainSection').style.display = 'block';
      
      // Show limited functionality message
      this.showTrialLimitations();
    }
  }

  showTrialLimitations() {
    // In trial mode, limit text to 100 characters
    const textInput = document.getElementById('textInput');
    textInput.maxLength = 100;
    textInput.placeholder = 'Trial mode: Limited to 100 characters. Activate for full access...';
  }

  setupEventListeners() {
    // Speed slider
    const speedSlider = document.getElementById('speedSlider');
    speedSlider.addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      document.getElementById('speedValue').textContent = value.toFixed(1);
      document.getElementById('speedLabel').textContent = this.getSpeedLabel(value);
      chrome.storage.local.set({ savedSpeed: value });
    });

    // Text input
    const textInput = document.getElementById('textInput');
    textInput.addEventListener('input', () => {
      this.updateCharCount();
      this.saveText();
    });

    // Import DOCX button
    document.getElementById('importBtn').addEventListener('click', () => {
      document.getElementById('fileInput').click();
    });

    // File input
    document.getElementById('fileInput').addEventListener('change', (e) => {
      this.handleFileImport(e.target.files[0]);
    });

    // Preserve HTML toggle
    const preserve = document.getElementById('preserveHtml');
    if (preserve) {
      preserve.addEventListener('change', async (e) => {
        await chrome.storage.local.set({ preserveHtml: !!e.target.checked });
      });
    }

    // Clear button
    document.getElementById('clearBtn').addEventListener('click', () => {
      textInput.value = '';
      this.updateCharCount();
      this.saveText();
    });

    // Start button
    document.getElementById('startBtn').addEventListener('click', () => {
      this.startTyping();
    });

    // Stop button
    document.getElementById('stopBtn').addEventListener('click', () => {
      this.stopTyping();
    });

    // Activation
    document.getElementById('copyMachineCode').addEventListener('click', async () => {
      const machineCode = document.getElementById('machineCode').textContent;
      await navigator.clipboard.writeText(machineCode);
      this.showMessage('Machine code copied!', 'success');
    });

    document.getElementById('activateBtn').addEventListener('click', () => {
      this.activateKey();
    });

    const openWhatsApp = async () => {
      const machineCode = document.getElementById('machineCode').textContent.trim();
      const text = encodeURIComponent(`I need an activation key for Typing Automator Chrome Extension\nMachine Code: ${machineCode}`);
      chrome.tabs.create({ url: `https://wa.me/256764894987?text=${text}` });
    };
    const openEmail = async () => {
      const machineCode = document.getElementById('machineCode').textContent.trim();
      const subject = encodeURIComponent('Activation key request - Typing Automator');
      const body = encodeURIComponent(`Hello,\n\nI need an activation key for Typing Automator Chrome Extension.\nMachine Code: ${machineCode}\n\nDuration: 3 days / 1 month / 1 year (choose one)\n\nThank you.`);
      chrome.tabs.create({ url: `mailto:lutherlear3@gmail.com?subject=${subject}&body=${body}` });
    };
    const waBtn = document.getElementById('getKeyWhatsApp');
    const emailBtn = document.getElementById('getKeyEmail');
    if (waBtn) waBtn.addEventListener('click', openWhatsApp);
    if (emailBtn) emailBtn.addEventListener('click', openEmail);

    // Admin link (long press simulation with click counter)
    let adminClicks = 0;
    let adminClickTimer;
    document.getElementById('adminLink').addEventListener('click', (e) => {
      e.preventDefault();
      adminClicks++;
      
      if (adminClicks === 5) {
        this.showAdminDialog();
        adminClicks = 0;
      }
      
      clearTimeout(adminClickTimer);
      adminClickTimer = setTimeout(() => {
        adminClicks = 0;
      }, 2000);
    });
  }

  async handleFileImport(file) {
    if (!file || !file.name.endsWith('.docx')) {
      this.showMessage('Please select a valid DOCX file', 'error');
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      // Extract both raw text and HTML
      const textResult = await mammoth.extractRawText({ arrayBuffer });
      const htmlResult = await mammoth.convertToHtml({ arrayBuffer });

      const cleanedText = this.cleanText(textResult.value);
      document.getElementById('textInput').value = cleanedText;
      this.updateCharCount();
      this.saveText();

      // Save HTML for optional formatting insert
      this.lastImportedHtml = htmlResult.value || '';
      this.showMessage('Document imported successfully', 'success');
    } catch (error) {
      console.error('Error importing DOCX:', error);
      this.showMessage('Failed to import document', 'error');
    }
  }

  cleanText(text) {
    if (!text) return '';
    
    return text
      // Remove zero-width spaces
      .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
      // Replace various spaces with standard space
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
      // Replace various dashes with standard hyphen
      .replace(/[\u2011\u2012-\u2015\u2212]/g, '-')
      // Replace smart quotes
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      // Replace bullets
      .replace(/[\u2022\u2023\u25E6\u2043\u2219]/g, '*')
      // Replace ellipsis
      .replace(/[\u2026]/g, '...')
      // Normalize line endings
      .replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      // Collapse multiple spaces
      .replace(/ +/g, ' ')
      // Collapse multiple newlines
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async startTyping() {
    const text = document.getElementById('textInput').value;
    if (!text) {
      this.showMessage('Please enter some text first', 'error');
      return;
    }

    const isActivated = await this.keyService.isActivated();
    if (!isActivated && text.length > 100) {
      this.showMessage('Trial mode: Text limited to 100 characters. Please activate for full access.', 'error');
      return;
    }

    this.isTyping = true;
    this.currentText = text;
    
    // Update UI
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('textInput').disabled = true;
    
    // First check if we can access the current tab
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (!tabs || tabs.length === 0) {
        this.stopTyping();
        this.showMessage('Error: No active tab found. Please try again.', 'error');
        return;
      }
      
      const tab = tabs[0];
      
      // Skip chrome:// and other restricted URLs
      if (tab.url && (tab.url.startsWith('chrome://') || 
                      tab.url.startsWith('chrome-extension://') ||
                      tab.url.startsWith('edge://') ||
                      tab.url.startsWith('about:'))) {
        this.stopTyping();
        this.showMessage('Cannot run on Chrome system pages. Please navigate to a website.', 'error');
        return;
      }
      
      try {
        // Query TinyMCE editors (ids) from MAIN world for picker
        const editors = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          world: 'MAIN',
          func: () => {
            try {
              if (!window.tinymce) return [];
              const list = (window.tinymce.EditorManager && window.tinymce.EditorManager.editors) || [];
              return list.map(e => ({ id: e.id, docTitle: document.title }));
            } catch (e) { return []; }
          }
        });
        const edList = (editors && editors[0] && editors[0].result) || [];
        // Populate picker if any
        const picker = document.getElementById('editorPicker');
        const select = document.getElementById('editorSelect');
        if (edList.length > 0 && picker && select) {
          picker.style.display = 'block';
          select.innerHTML = '';
          const opt0 = document.createElement('option');
          opt0.value = '';
          opt0.textContent = 'Auto-detect active editor';
          select.appendChild(opt0);
          edList.forEach(e => {
            const opt = document.createElement('option');
            opt.value = e.id;
            opt.textContent = e.id;
            select.appendChild(opt);
          });
          select.addEventListener('change', async () => {
            await chrome.storage.local.set({ selectedEditorId: select.value || null });
          });
        }

        // Build payload
        const preserveHtml = !!document.getElementById('preserveHtml')?.checked;
        const selectedEditorId = document.getElementById('editorSelect')?.value || null;
        const htmlToSend = preserveHtml ? (this.lastImportedHtml || '') : '';
        await chrome.storage.local.set({ preserveHtml, savedHtml: htmlToSend, selectedEditorId });

        // Delegate to background flow (same path used by context menu, reliable for iframe editors)
        chrome.runtime.sendMessage({
          action: 'start_typing_for_tab',
          tabId: tab.id,
          preferHtml: preserveHtml
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Start error:', chrome.runtime.lastError);
            this.stopTyping();
            this.showMessage('Error: Could not initialize typing. Please refresh the page.', 'error');
            return;
          }
          if (!response || !response.ok) {
            this.stopTyping();
            this.showMessage('Error: Could not start typing on this page.', 'error');
            return;
          }
          // Show success message and close popup
          this.showMessage('Typing started. Place/focus your cursor in the target field.', 'success');
        });
      } catch (error) {
        console.error('Script injection/broadcast error:', error);
        this.stopTyping();
        this.showMessage('Error: Could not initialize typing. Please refresh the page.', 'error');
      }
    });
  }

  stopTyping() {
    this.isTyping = false;
    
    // Update UI
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('textInput').disabled = false;
    
    // Stop using background flow (also stops TinyMCE main-world runner)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) return;
      chrome.runtime.sendMessage({
        action: 'stop_typing_for_tab',
        tabId: tabs[0].id
      });
    });
  }

  async syncTypingState() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs || tabs.length === 0) return;
      const tab = tabs[0];
      if (!tab || !tab.id) return;

      const res = await chrome.runtime.sendMessage({
        action: 'is_typing_in_tab',
        tabId: tab.id
      });

      const active = !!(res && res.ok && res.isTyping);
      this.isTyping = active;
      document.getElementById('startBtn').disabled = active;
      document.getElementById('stopBtn').disabled = !active;
      document.getElementById('textInput').disabled = active;
    } catch (e) {
      // Ignore status sync errors; keep default UI state.
    }
  }

  updateCharCount() {
    const text = document.getElementById('textInput').value;
    document.getElementById('charCount').textContent = text.length;
  }

  saveText() {
    const text = document.getElementById('textInput').value;
    chrome.storage.local.set({ savedText: text });
  }

  async loadSavedText() {
    const result = await chrome.storage.local.get(['savedText','preserveHtml']);
    if (result.savedText) {
      document.getElementById('textInput').value = result.savedText;
      this.updateCharCount();
    }
    const preserve = document.getElementById('preserveHtml');
    if (preserve && typeof result.preserveHtml === 'boolean') {
      preserve.checked = result.preserveHtml;
    }
  }

  async loadSavedSpeed() {
    const result = await chrome.storage.local.get('savedSpeed');
    const speed = parseFloat(result.savedSpeed);
    const slider = document.getElementById('speedSlider');
    if (!isNaN(speed) && slider) {
      slider.value = speed;
      document.getElementById('speedValue').textContent = speed.toFixed(1);
      document.getElementById('speedLabel').textContent = this.getSpeedLabel(speed);
    }
  }

  getSpeedLabel(speed) {
    if (speed <= 0.5) return 'Very Slow';
    if (speed <= 1.0) return 'Normal';
    if (speed <= 2.0) return 'Fast';
    if (speed <= 4.0) return 'Very Fast';
    if (speed <= 7.0) return 'Ultra Fast';
    return 'Maximum';
  }

  showMessage(message, type) {
    const msgDiv = document.getElementById('activationMessage');
    msgDiv.textContent = message;
    msgDiv.className = `activation-message ${type}`;
    
    setTimeout(() => {
      msgDiv.className = 'activation-message';
      msgDiv.textContent = '';
    }, 3000);
  }

  async activateKey() {
    const key = document.getElementById('activationKey').value.trim();
    if (!key) {
      this.showMessage('Please enter an activation key', 'error');
      return;
    }

    const keyType = await this.keyService.verifyKey(key);
    if (keyType) {
      await this.keyService.activateKey(key, keyType);
      this.showMessage('Activation successful!', 'success');
      setTimeout(() => {
        location.reload();
      }, 1500);
    } else {
      this.showMessage('Invalid activation key', 'error');
    }
  }

  async showAdminDialog() {
    const password = prompt('Enter admin password:');
    if (password === 'Katumb@@2222') {
      if (confirm('Reset activation? This will expire the current subscription.')) {
        await this.keyService.clearActivationData();
        alert('Activation has been reset');
        location.reload();
      }
    } else if (password) {
      alert('Invalid password');
    }
  }
}

// Key Verification Service
class KeyVerification {
  constructor() {
    // MUST match the desktop keygen tool salts exactly
    this.machineHashSalt = 'T1Y2P3I4N5G6A7U8T9O0';
    this.checksumSalt = 'k3y@S@lt&V3r1f1c@t10n';
  }

  async getMachineCode() {
    const result = await chrome.storage.local.get('machine_code');
    
    if (!result.machine_code) {
      // Generate a unique code based on extension ID and timestamp
      const random = Date.now().toString() + Math.random().toString();
      const hash = await this.sha256(random + this.machineHashSalt);
      const codeChars = hash.substring(0, 12).toUpperCase();
      const machineCode = `${codeChars.substring(0, 4)}-${codeChars.substring(4, 8)}-${codeChars.substring(8, 12)}`;
      
      await chrome.storage.local.set({ machine_code: machineCode });
      return machineCode;
    }
    
    return result.machine_code;
  }

  async getCurrentKeyVersion() {
    const result = await chrome.storage.local.get('activation_version');
    return result.activation_version || 0;
  }

  async updateKeyVersion(version) {
    await chrome.storage.local.set({ activation_version: version });
  }

  async verifyKey(key) {
    try {
      const normalizedKey = key.trim().toUpperCase().replace(/ /g, '');
      const parts = normalizedKey.split('-');
      
      if (parts.length !== 4) return null;
      
      const [prefix, versionStr, providedHash, providedChecksum] = parts;
      const version = parseInt(versionStr);
      
      if (isNaN(version)) return null;
      
      const machineCode = await this.getMachineCode();
      const plainMachineCode = machineCode.replace(/-/g, '');
      const expectedHash = await this.createMachineHash(plainMachineCode);
      
      if (providedHash !== expectedHash) return null;
      
      const currentVersion = await this.getCurrentKeyVersion();
      if (version <= currentVersion && currentVersion > 0) return null;
      
      let keyType;
      switch (prefix) {
        case '3DAY': keyType = 'threeDay'; break;
        case 'MNTH': keyType = 'monthly'; break;
        case 'YEAR': keyType = 'yearly'; break;
        default: return null;
      }
      
      const expectedChecksum = await this.generateChecksum(expectedHash, prefix, version);
      if (providedChecksum !== expectedChecksum) return null;
      
      await this.updateKeyVersion(version);
      return keyType;
    } catch (e) {
      console.error('Error verifying key:', e);
      return null;
    }
  }

  async activateKey(key, type) {
    const now = new Date();
    let expirationDate;
    
    switch (type) {
      case 'threeDay':
        expirationDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        expirationDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
        break;
      case 'yearly':
        expirationDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
        break;
    }
    
    await chrome.storage.local.set({
      activation_key: key,
      activation_type: type,
      expiration_date: expirationDate.toISOString(),
      activation_date: now.toISOString()
    });
  }

  async isActivated() {
    const result = await chrome.storage.local.get(['expiration_date', 'activation_key']);
    
    if (!result.expiration_date || !result.activation_key) return false;
    
    try {
      const expirationDate = new Date(result.expiration_date);
      const now = new Date();
      
      if (now >= expirationDate) {
        await this.clearActivationData();
        return false;
      }
      
      return true;
    } catch (e) {
      return false;
    }
  }

  async getRemainingDays() {
    const result = await chrome.storage.local.get('expiration_date');
    if (!result.expiration_date) return 0;
    
    const expirationDate = new Date(result.expiration_date);
    const now = new Date();
    const diff = expirationDate - now;
    
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  async clearActivationData() {
    await chrome.storage.local.remove([
      'activation_key',
      'activation_type',
      'expiration_date',
      'activation_date'
    ]);
  }

  async createMachineHash(machineCode) {
    const hash = await this.sha256(machineCode + this.machineHashSalt);
    return hash.substring(0, 12).toUpperCase();
  }

  async generateChecksum(machineHash, prefix, version) {
    const input = `${prefix}-${version}-${machineHash}-${this.checksumSalt}`;
    const hash = await this.sha256(input);
    return hash.substring(0, 4).toUpperCase();
  }

  async sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new TypingAutomator();
});
