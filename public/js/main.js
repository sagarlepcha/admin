// Utility functions
class Utils {
    static formatDate(dateString) {
        return new Date(dateString).toLocaleDateString();
    }

    static formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    static showLoading() {
        // Show loading indicator
        let loader = document.getElementById('loadingIndicator');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'loadingIndicator';
            loader.innerHTML = `
                <div class="loading-spinner">
                    <div class="spinner"></div>
                    <p>Loading...</p>
                </div>
            `;
            loader.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(255,255,255,0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999;
            `;
            document.body.appendChild(loader);
        }
    }

    static hideLoading() {
        const loader = document.getElementById('loadingIndicator');
        if (loader) {
            loader.remove();
        }
    }

    static showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 3000);
    }
}

// Data management
class DataManager {
    static async loadDashboardData() {
        try {
            Utils.showLoading();
            
            const [products, users, orders, categories] = await Promise.all([
                api.getProducts(),
                api.getUsers(),
                api.getOrders(),
                api.getCategories()
            ]);

            return {
                products: products || [],
                users: users || [],
                orders: orders || [],
                categories: categories || []
            };
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
            Utils.showNotification('Failed to load dashboard data', 'error');
            return { products: [], users: [], orders: [], categories: [] };
        } finally {
            Utils.hideLoading();
        }
    }

    static async loadTableData(endpoint, containerId) {
        try {
            Utils.showLoading();
            const data = await api.request(endpoint);
            this.renderTable(data, containerId);
        } catch (error) {
            console.error(`Failed to load ${endpoint}:`, error);
            Utils.showNotification(`Failed to load data`, 'error');
        } finally {
            Utils.hideLoading();
        }
    }

    static renderTable(data, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // This would be customized per table type
        container.innerHTML = this.generateTableHTML(data);
    }

    static generateTableHTML(data) {
        if (!data || data.length === 0) {
            return '<p class="no-data">No data available</p>';
        }

        // Generic table generation - should be overridden per page
        const headers = Object.keys(data[0]);
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        ${headers.map(header => `<th>${header}</th>`).join('')}
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => `
                        <tr>
                            ${headers.map(header => `<td>${item[header]}</td>`).join('')}
                            <td class="actions">
                                <button class="btn-edit" onclick="editItem('${item.id}')">Edit</button>
                                <button class="btn-delete" onclick="deleteItem('${item.id}')">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }

    // Logout functionality
    const logoutButtons = document.querySelectorAll('.btn-logout');
    logoutButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            auth.logout();
        });
    });

    // Load dashboard data if on dashboard
    if (window.location.pathname.includes('dashboard.html')) {
        initializeDashboard();
    }

    // Load specific page data
    if (window.location.pathname.includes('users.html')) {
        DataManager.loadTableData('/users', 'usersTable');
    }

    if (window.location.pathname.includes('products.html')) {
        DataManager.loadTableData('/products', 'productsTable');
    }

    if (window.location.pathname.includes('categories.html')) {
        DataManager.loadTableData('/categories', 'categoriesTable');
    }

    if (window.location.pathname.includes('orders.html')) {
        DataManager.loadTableData('/orders', 'ordersTable');
    }
});

// Dashboard specific functions
async function initializeDashboard() {
    const data = await DataManager.loadDashboardData();
    updateDashboardStats(data);
    renderRecentActivity(data.orders);
}

function updateDashboardStats(data) {
    document.getElementById('totalUsers').textContent = data.users.length;
    document.getElementById('totalProducts').textContent = data.products.length;
    document.getElementById('totalOrders').textContent = data.orders.length;
    document.getElementById('totalCategories').textContent = data.categories.length;
}

function renderRecentActivity(orders) {
    const container = document.getElementById('recentActivity');
    if (!container) return;

    const recentOrders = orders.slice(0, 5); // Get last 5 orders
    container.innerHTML = recentOrders.map(order => `
        <div class="activity-item">
            <div class="activity-icon">📦</div>
            <div class="activity-content">
                <p><strong>Order #${order.id}</strong> - ${Utils.formatCurrency(order.total)}</p>
                <span class="activity-time">${Utils.formatDate(order.createdAt)}</span>
            </div>
        </div>
    `).join('');
}

// Global functions for actions
function editItem(id) {
    Utils.showNotification(`Edit item ${id} - This would open edit modal`, 'info');
}

async function deleteItem(id) {
    if (confirm('Are you sure you want to delete this item?')) {
        try {
            // Determine endpoint based on current page
            const currentPage = window.location.pathname;
            let endpoint = '';
            
            if (currentPage.includes('users')) endpoint = `/users/${id}`;
            else if (currentPage.includes('products')) endpoint = `/products/${id}`;
            else if (currentPage.includes('categories')) endpoint = `/categories/${id}`;
            
            if (endpoint) {
                await api.request(endpoint, { method: 'DELETE' });
                Utils.showNotification('Item deleted successfully');
                // Reload the table
                DataManager.loadTableData(endpoint.split('/')[1], `${endpoint.split('/')[1]}Table`);
            }
        } catch (error) {
            Utils.showNotification('Failed to delete item', 'error');
        }
    }
}

// Make utils global
window.Utils = Utils;
window.DataManager = DataManager;