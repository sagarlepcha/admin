class AuthService {
    constructor() {
        this.token = localStorage.getItem('admin_token');
        this.checkAuth();
    }

    checkAuth() {
        const currentPage = window.location.pathname.split('/').pop();
        
        if (this.isLoggedIn() && currentPage === 'index.html') {
            window.location.href = 'dashboard.html';
        } else if (!this.isLoggedIn() && currentPage !== 'index.html') {
            window.location.href = 'index.html';
        }
    }

    isLoggedIn() {
        return !!this.token && !this.isTokenExpired();
    }

    isTokenExpired() {
        // Simple token expiration check
        // In a real app, you'd decode the JWT and check exp
        return false;
    }

    async login(email, password) {
        try {
            const response = await api.login(email, password);
            
            if (response.token) {
                api.setToken(response.token);
                this.token = response.token;
                window.location.href = 'dashboard.html';
                return true;
            } else {
                throw new Error('Invalid login response');
            }
        } catch (error) {
            console.error('Login failed:', error);
            this.showError('Login failed. Please check your credentials.');
            return false;
        }
    }

    logout() {
        api.logout();
        this.token = null;
        window.location.href = 'index.html';
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.innerHTML = `
            <div class="error-content">
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #e74c3c;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        `;
        
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            if (errorDiv.parentElement) {
                errorDiv.remove();
            }
        }, 5000);
    }
}

// Initialize auth service
window.auth = new AuthService();