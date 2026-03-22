const API_URL = 'http://localhost:3000/api';

// Toggle between login and register forms
function toggleForm(formType) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (formType === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }
}

// Show message to user
function showMessage(text, type = 'success') {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;
    messageEl.classList.remove('hidden');
    
    setTimeout(() => {
        messageEl.classList.add('hidden');
    }, 5000);
}

// Login form handler
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (data.requireMFA) {
                // Store temporary token
                sessionStorage.setItem('tempToken', data.tempToken);
                sessionStorage.setItem('username', username);
                
                // Show MFA form
                document.getElementById('loginForm').classList.add('hidden');
                document.getElementById('mfaForm').classList.remove('hidden');
                
                showMessage('Please enter your 2FA code', 'success');
            } else {
                // Direct login (shouldn't happen with MFA enabled)
                sessionStorage.setItem('token', data.token);
                sessionStorage.setItem('username', username);
                window.location.href = 'portfolio.html';
            }
        } else {
            showMessage(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage('Connection error. Please try again.', 'error');
        console.error('Login error:', error);
    }
});

// Register form handler
document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store temporary token
            sessionStorage.setItem('tempToken', data.tempToken);
            sessionStorage.setItem('username', username);
            
            // Show MFA setup
            document.getElementById('registerForm').classList.add('hidden');
            document.getElementById('mfaForm').classList.remove('hidden');
            document.getElementById('mfaSetup').classList.remove('hidden');
            
            // Display QR code
            document.getElementById('qrcode-container').innerHTML = data.qrCode;
            
            // Display master code
            document.getElementById('masterCode').textContent = data.masterCode;
            
            showMessage('Account created! Set up your 2FA authenticator.', 'success');
        } else {
            showMessage(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage('Connection error. Please try again.', 'error');
        console.error('Registration error:', error);
    }
});

// MFA form handler
document.getElementById('mfa-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const code = document.getElementById('mfa-code').value;
    const useMasterCode = document.getElementById('use-master-code').checked;
    const tempToken = sessionStorage.getItem('tempToken');
    
    if (!tempToken) {
        showMessage('Session expired. Please login again.', 'error');
        logout();
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/verify-mfa`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                tempToken, 
                code,
                useMasterCode 
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            sessionStorage.setItem('token', data.token);
            sessionStorage.removeItem('tempToken');
            showMessage('Authentication successful!', 'success');
            
            setTimeout(() => {
                window.location.href = 'portfolio.html';
            }, 1000);
        } else {
            showMessage(data.message || 'Verification failed', 'error');
        }
    } catch (error) {
        showMessage('Connection error. Please try again.', 'error');
        console.error('MFA verification error:', error);
    }
});

// Handle master code checkbox
document.getElementById('use-master-code')?.addEventListener('change', (e) => {
    const codeInput = document.getElementById('mfa-code');
    if (e.target.checked) {
        codeInput.placeholder = 'Enter your master code';
        codeInput.maxLength = 32;
    } else {
        codeInput.placeholder = 'Enter 6-digit code';
        codeInput.maxLength = 6;
    }
    codeInput.value = '';
});

// Logout function
function logout() {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

// Check authentication on page load
window.addEventListener('DOMContentLoaded', () => {
    const token = sessionStorage.getItem('token');
    const currentPage = window.location.pathname;
    
    if (currentPage.includes('portfolio.html') && !token) {
        window.location.href = 'index.html';
    } else if (currentPage.includes('index.html') && token) {
        window.location.href = 'portfolio.html';
    }
});
