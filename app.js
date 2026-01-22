/**
 * Camama Limitada - App Logic v2
 * Enhanced with Categories, Product Details, and improved Admin.
 */

// Initial Data Seeding
const INITIAL_PRODUCTS = [
    { id: 1, name: "Vara de Pesca Carbono Elite", price: 25000, category: "Pesca", image: "assets/rod.png", stock: 15, description: "Vara de carbono de alta resistência, ideal para pesca em alto mar.", reviews: [{ user: "João", rating: 5, comment: "Excelente qualidade!" }] },
    { id: 2, name: "Carretilha Gold Series", price: 45000, category: "Pesca", image: "assets/reel.png", stock: 8, description: "Carretilha com rolamentos de precisão e acabamento em ouro.", reviews: [] },
    { id: 3, name: "Kit Iscas Artificiais", price: 12000, category: "Pesca", image: "assets/lures.png", stock: 25, description: "Conjunto diversificado de iscas para todos os tipos de peixe.", reviews: [{ user: "Maria", rating: 4, comment: "Boas iscas, mas a caixa poderia ser melhor." }] },
    { id: 4, name: "Colete de Pesca Pro", price: 15000, category: "Roupa", image: "assets/vest.png", stock: 20, description: "Colete com múltiplos bolsos e tecido respirável.", reviews: [] },
    { id: 5, name: "Chapéu Impermeável", price: 5000, category: "Acessórios", image: "assets/hat.png", stock: 30, description: "Proteção total contra sol e chuva.", reviews: [] },
    { id: 6, name: "Linha Multifilamento 500m", price: 5000, category: "Pesca", image: "assets/rod.png", stock: 50, description: "Linha ultra resistente.", reviews: [] }
];

const CONFIG = {
    STORE_NAME: "Camama Limitada",
};

// State Management Wrapper
const Store = {
    getProducts: () => {
        const p = JSON.parse(localStorage.getItem('products'));
        // Merge with initial if missing (migration strategy) or empty
        if (!p || p.length === 0) return INITIAL_PRODUCTS;
        return p;
    },
    saveProducts: (products) => localStorage.setItem('products', JSON.stringify(products)),

    getCart: () => JSON.parse(localStorage.getItem('cart')) || [],
    saveCart: (cart) => localStorage.setItem('cart', JSON.stringify(cart)),

    getSales: () => JSON.parse(localStorage.getItem('sales')) || [],
    saveSale: (sale) => {
        const sales = Store.getSales();
        sales.push(sale);
        localStorage.setItem('sales', JSON.stringify(sales));
    },

    getOrderCounter: () => parseInt(localStorage.getItem('orderCounter')) || 1000,
    incrementOrderCounter: () => {
        const current = Store.getOrderCounter();
        localStorage.setItem('orderCounter', current + 1);
        return current + 1;
    },

    init: () => {
        if (!localStorage.getItem('products')) {
            Store.saveProducts(INITIAL_PRODUCTS);
        } else {
            // Check if we need to migrate/add new default items (simple check)
            const current = JSON.parse(localStorage.getItem('products'));
            if (current.length < 3) { // Force update if too few items (dev reset)
                // Only for dev purposes, usually we'd do a careful migration
                // Store.saveProducts(INITIAL_PRODUCTS); 
            }
        }
    }
};

Store.init();

// --- Frontend Logic (index.html) ---

const App = {
    state: {
        products: Store.getProducts(),
        cart: Store.getCart(),
        activeInvoice: null,
        currentCategory: 'Todos'
    },

    init: () => {
        App.renderCategories();
        App.renderProducts();
        App.updateCartUI();
        App.setupListeners();
    },

    renderCategories: () => {
        const filterContainer = document.querySelector('.category-filter');
        if (!filterContainer) return;

        const categories = ['Todos', ...new Set(App.state.products.map(p => p.category || 'Pesca'))];
        filterContainer.innerHTML = categories.map(cat => `
            <button class="category-btn ${cat === App.state.currentCategory ? 'active' : ''}" 
                    onclick="App.setCategory('${cat}')">${cat}</button>
        `).join('');
    },

    setCategory: (cat) => {
        App.state.currentCategory = cat;
        App.renderCategories();
        App.renderProducts();
    },

    renderProducts: () => {
        const grid = document.getElementById('products-grid');
        if (!grid) return;

        const filtered = App.state.currentCategory === 'Todos'
            ? App.state.products
            : App.state.products.filter(p => p.category === App.state.currentCategory);

        grid.innerHTML = filtered.map(p => `
            <div class="product-card" onclick="App.openProductModal(${p.id})">
                <img src="${p.image}" alt="${p.name}">
                <h3>${p.name}</h3>
                <p class="stock">Estoque: ${p.stock} unidades</p>
                <div class="price">${p.price.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}</div>
                <button class="btn" onclick="event.stopPropagation(); App.openProductModal(${p.id})">Ver Detalhes</button>
            </div>
        `).join('');
    },

    openProductModal: (id) => {
        const product = App.state.products.find(p => p.id === id);
        if (!product) return;

        const modal = document.getElementById('product-modal');
        const content = document.getElementById('product-modal-content');

        // Generate Stars
        const stars = (rating) => '★'.repeat(rating) + '☆'.repeat(5 - rating);

        content.innerHTML = `
            <div class="product-detail-grid">
                <img src="${product.image}" class="product-detail-img">
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <div class="price" style="font-size: 1.5rem; color: #000;">${product.price.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}</div>
                    <p class="product-description">${product.description || 'Sem descrição.'}</p>
                    <p class="stock">Estoque Disponível: ${product.stock}</p>
                    
                    <div class="qty-selector">
                        <button class="qty-btn" onclick="App.adjustModalQty(-1)">-</button>
                        <input type="number" id="modal-qty" class="qty-input" value="1" min="1" max="${product.stock}" readonly>
                        <button class="qty-btn" onclick="App.adjustModalQty(1, ${product.stock})">+</button>
                    </div>

                    <button class="btn" style="margin-top: 1rem; width: 100%;" onclick="App.addToCartFromModal(${product.id})">Adicionar ao Carrinho</button>

                    <div class="reviews-section">
                        <h4>Avaliações</h4>
                        ${(product.reviews || []).length > 0 ? product.reviews.map(r => `
                            <div class="review-item">
                                <strong>${r.user}</strong> <span class="stars">${stars(r.rating)}</span>
                                <p>"${r.comment}"</p>
                            </div>
                        `).join('') : '<p>Seja o primeiro a avaliar!</p>'}
                    </div>
                </div>
            </div>
        `;
        modal.classList.add('active');
    },

    adjustModalQty: (delta, max) => {
        const input = document.getElementById('modal-qty');
        let val = parseInt(input.value) + delta;
        if (val < 1) val = 1;
        if (max && val > max) val = max;
        input.value = val;
    },

    addToCartFromModal: (id) => {
        const qty = parseInt(document.getElementById('modal-qty').value);
        App.addToCart(id, qty);
        document.getElementById('product-modal').classList.remove('active');
    },

    addToCart: (id, qty = 1) => {
        const product = App.state.products.find(p => p.id === id);
        if (!product || product.stock <= 0) return;

        const existingItem = App.state.cart.find(item => item.productId === id);
        const currentQtyInCart = existingItem ? existingItem.qty : 0;

        if (currentQtyInCart + qty > product.stock) {
            alert("Estoque insuficiente.");
            return;
        }

        if (existingItem) {
            existingItem.qty += qty;
        } else {
            App.state.cart.push({ productId: id, qty: qty, name: product.name, price: product.price, image: product.image });
        }

        Store.saveCart(App.state.cart);
        App.updateCartUI();
        alert("Produto adicionado!");
    },

    updateCartItemQty: (id, delta) => {
        const item = App.state.cart.find(i => i.productId === id);
        const product = App.state.products.find(p => p.id === id);

        if (!item || !product) return;

        let newQty = item.qty + delta;
        if (newQty > product.stock) {
            alert("Limite de estoque atingido.");
            return;
        }
        if (newQty < 1) {
            if (confirm("Remover item?")) App.removeFromCart(id);
            return;
        }

        item.qty = newQty;
        Store.saveCart(App.state.cart);
        App.updateCartUI();
    },

    removeFromCart: (id) => {
        App.state.cart = App.state.cart.filter(item => item.productId !== id);
        Store.saveCart(App.state.cart);
        App.updateCartUI();
    },

    updateCartUI: () => {
        const count = App.state.cart.reduce((sum, item) => sum + item.qty, 0);
        const cartCountEl = document.getElementById('cart-count');
        if (cartCountEl) cartCountEl.textContent = count;

        App.renderCartModal();
    },

    renderCartModal: () => {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartTotalEl = document.getElementById('cart-total');
        if (!cartItemsContainer) return;

        if (App.state.cart.length === 0) {
            cartItemsContainer.innerHTML = '<p>Seu carrinho está vazio.</p>';
            cartTotalEl.textContent = 'Total: 0 AOA';
            return;
        }

        let total = 0;
        cartItemsContainer.innerHTML = App.state.cart.map(item => {
            const itemTotal = item.price * item.qty;
            total += itemTotal;
            return `
                <div class="cart-item">
                    <img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover; margin-right: 10px;">
                    <div style="flex: 1;">
                        <strong>${item.name}</strong><br>
                        ${item.price.toLocaleString('pt-AO')} AOA
                    </div>
                    <div class="qty-selector" style="margin: 0 10px;">
                        <button class="qty-btn" onclick="App.updateCartItemQty(${item.productId}, -1)">-</button>
                        <span>${item.qty}</span>
                        <button class="qty-btn" onclick="App.updateCartItemQty(${item.productId}, 1)">+</button>
                    </div>
                    <button class="btn btn-danger" style="padding: 5px 10px;" onclick="App.removeFromCart(${item.productId})">X</button>
                </div>
            `;
        }).join('');

        cartTotalEl.textContent = `Total: ${total.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}`;
    },

    setupListeners: () => {
        const cartIcon = document.querySelector('.cart-icon');
        const cartModal = document.getElementById('cart-modal');
        const checkoutModal = document.getElementById('checkout-modal');

        if (cartIcon) cartIcon.addEventListener('click', () => cartModal.classList.add('active'));

        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.remove('active');
            });
        });

        // Close modal on outside click
        window.onclick = (event) => {
            if (event.target.classList.contains('modal')) {
                event.target.classList.remove('active');
            }
        };

        const checkoutBtn = document.getElementById('btn-checkout');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                if (App.state.cart.length === 0) return alert("Carrinho vazio!");
                cartModal.classList.remove('active');
                checkoutModal.classList.add('active');
            });
        }

        const invoiceForm = document.getElementById('invoice-form');
        if (invoiceForm) {
            invoiceForm.addEventListener('submit', (e) => {
                e.preventDefault();
                App.generateInvoice();
            });
        }

    },

    generateInvoice: () => {
        const name = document.getElementById('customer-name').value;
        const gender = document.getElementById('customer-gender').value;
        const age = document.getElementById('customer-age').value;
        const address = document.getElementById('customer-address').value;

        const orderId = Store.incrementOrderCounter();
        const date = new Date().toLocaleDateString('pt-AO');
        let total = 0;

        const invoiceItemsHtml = App.state.cart.map(item => {
            total += item.price * item.qty;
            return `<tr><td>${item.name}</td><td>${item.qty}</td><td>${item.price.toLocaleString('pt-AO')}</td><td>${(item.price * item.qty).toLocaleString('pt-AO')}</td></tr>`;
        }).join('');

        const invoiceHtml = `
            <div class="invoice-header">
                <h2>${CONFIG.STORE_NAME}</h2>
                <p>Fatura #${orderId}</p>
                <p>Data: ${date}</p>
            </div>
            <p><strong>Cliente:</strong> ${name}</p>
            <p><strong>Endereço:</strong> ${address}</p>
            <hr>
            <table>
                <thead><tr><th>Item</th><th>Qtd</th><th>Unit.</th><th>Total</th></tr></thead>
                <tbody>${invoiceItemsHtml}</tbody>
            </table>
            <hr>
            <h3>Total a Pagar: ${total.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}</h3>
        `;

        App.state.activeInvoice = {
            orderId,
            dateRaw: new Date().toISOString(),
            customer: { name, gender, age, address },
            items: [...App.state.cart],
            total,
            html: invoiceHtml
        };

        document.getElementById('invoice-display').innerHTML = invoiceHtml;
        document.getElementById('checkout-modal').classList.remove('active');
        document.getElementById('invoice-modal').classList.add('active');
    },

    confirmPurchase: () => {
        if (!App.state.activeInvoice) return;

        const products = Store.getProducts();
        App.state.activeInvoice.items.forEach(item => {
            const productIndex = products.findIndex(p => p.id === item.productId);
            if (productIndex > -1) {
                products[productIndex].stock -= item.qty;
            }
        });
        Store.saveProducts(products);
        Store.saveSale(App.state.activeInvoice);

        App.state.cart = [];
        Store.saveCart([]);
        App.state.products = products;
        App.renderProducts();
        App.updateCartUI();

        alert("Compra confirmada com sucesso!");
        document.getElementById('invoice-modal').classList.remove('active');
        App.state.activeInvoice = null;
    },

    cancelPurchase: () => {
        if (confirm("Tem certeza que deseja cancelar a compra?")) {
            document.getElementById('invoice-modal').classList.remove('active');
            App.state.activeInvoice = null;
        }
    },

    downloadInvoice: (specificInvoice = null) => {
        const inv = specificInvoice || App.state.activeInvoice;
        if (!inv) return;

        // Create a temporary element for PDF generation
        const element = document.createElement('div');
        element.innerHTML = `
            <div style="font-family: 'Times New Roman', serif; padding: 40px;">
                ${inv.html}
                <div style="margin-top: 50px; text-align: center; font-size: 0.8rem; color: #666;">
                    <p>Obrigado pela preferência!</p>
                    <p>Camama Limitada - Luanda, Angola</p>
                </div>
            </div>
        `;

        const opt = {
            margin: 10,
            filename: `Fatura-${inv.orderId}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Append to body to ensure rendering (rendering off-DOM elements can be flaky)
        element.style.position = 'absolute';
        element.style.left = '-9999px';
        element.style.top = '0';
        document.body.appendChild(element);

        // Use html2pdf library
        if (window.html2pdf) {
            html2pdf().set(opt).from(element).save().then(() => {
                document.body.removeChild(element);
            }).catch(err => {
                console.error(err);
                alert("Erro ao gerar PDF.");
                document.body.removeChild(element);
            });
        } else {
            alert("Erro: Biblioteca de PDF não carregada.");
            document.body.removeChild(element);
        }
    }
};

// --- Admin Logic (admin.html) ---

const Admin = {
    init: () => {
        Admin.renderStock();
        Admin.renderSalesStats();
        Admin.renderDemographics();
        Admin.renderInvoices();

        document.getElementById('add-product-form').addEventListener('submit', Admin.handleAddProduct);
    },

    renderStock: () => {
        const products = Store.getProducts();
        const tbody = document.getElementById('admin-stock-body');
        if (!tbody) return;

        tbody.innerHTML = products.map(p => `
            <tr>
                <td>${p.id}</td>
                <td><img src="${p.image}" width="30"> ${p.name}</td>
                <td>${p.category || '-'}</td>
                <td>
                    <button onclick="Admin.changeStock(${p.id}, -1)">-</button>
                    ${p.stock}
                    <button onclick="Admin.changeStock(${p.id}, 1)">+</button>
                </td>
                <td>
                    <button class="btn btn-danger" style="padding: 2px 5px;" onclick="Admin.deleteProduct(${p.id})">Del</button>
                </td>
            </tr>
        `).join('');
    },

    changeStock: (id, delta) => {
        const products = Store.getProducts();
        const p = products.find(x => x.id === id);
        if (p) {
            p.stock += delta;
            if (p.stock < 0) p.stock = 0;
            Store.saveProducts(products);
            Admin.renderStock();
        }
    },

    deleteProduct: (id) => {
        if (!confirm("Deletar produto?")) return;
        let products = Store.getProducts();
        products = products.filter(p => p.id !== id);
        Store.saveProducts(products);
        Admin.renderStock();
    },

    handleAddProduct: (e) => {
        e.preventDefault();
        const name = document.getElementById('new-p-name').value;
        const price = parseInt(document.getElementById('new-p-price').value);
        const stock = parseInt(document.getElementById('new-p-stock').value);
        const category = document.getElementById('new-p-category').value;
        const desc = document.getElementById('new-p-desc').value;

        // Simple image selection map for demo
        let image = "assets/rod.png";
        if (category === 'Roupa') image = "assets/vest.png";
        if (category === 'Acessórios') image = "assets/hat.png";

        const products = Store.getProducts();
        const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;

        products.push({
            id: newId,
            name, price, stock, category, image,
            description: desc,
            reviews: []
        });

        Store.saveProducts(products);
        Admin.renderStock();
        e.target.reset();
        alert("Produto adicionado!");
    },

    renderSalesStats: () => {
        // Same as before...
        const sales = Store.getSales();
        const totalSales = sales.length;
        const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);

        document.getElementById('total-orders').textContent = totalSales;
        document.getElementById('total-revenue').textContent = totalRevenue.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' });

        // Chart logic...
        const daysMap = {};
        sales.forEach(sale => {
            const date = new Date(sale.dateRaw).toLocaleDateString('pt-AO', { weekday: 'long' });
            daysMap[date] = (daysMap[date] || 0) + 1;
        });
        const chartContainer = document.getElementById('sales-chart');
        if (chartContainer) {
            chartContainer.innerHTML = Object.entries(daysMap).map(([day, count]) => `
                <div class="bar" style="height: ${count * 20}px; min-height: 20px;" data-value="${count}">
                     <span style="position: absolute; bottom: -25px; left: 50%; transform: translateX(-50%); font-size: 0.7rem;">${day.substring(0, 3)}</span>
                </div>
            `).join('');
        }
    },

    renderDemographics: () => {
        // Same as before...
        const sales = Store.getSales();
        const genderMap = {};
        const ageGroups = { 'Criança': 0, 'Adolescente': 0, 'Adulto': 0, 'Idoso': 0 };

        sales.forEach(sale => {
            const g = sale.customer.gender;
            genderMap[g] = (genderMap[g] || 0) + 1;
            const age = parseInt(sale.customer.age);
            if (age < 12) ageGroups['Criança']++;
            else if (age < 18) ageGroups['Adolescente']++;
            else if (age < 60) ageGroups['Adulto']++;
            else ageGroups['Idoso']++;
        });

        const demoContainer = document.getElementById('demographics-stats');
        if (demoContainer) {
            let html = '<h4>Por Gênero</h4><ul>';
            for (const [g, count] of Object.entries(genderMap)) {
                html += `<li>${g}: ${count}</li>`;
            }
            html += '</ul><h4>Por Idade</h4><ul>';
            for (const [group, count] of Object.entries(ageGroups)) {
                html += `<li>${group}: ${count}</li>`;
            }
            html += '</ul>';
            demoContainer.innerHTML = html;
        }
    },

    renderInvoices: () => {
        const sales = Store.getSales();
        const tbody = document.getElementById('admin-invoices-body');
        if (!tbody) return;

        tbody.innerHTML = sales.map(s => `
            <tr>
                <td>#${s.orderId}</td>
                <td>${new Date(s.dateRaw).toLocaleDateString()}</td>
                <td>${s.customer.name}</td>
                <td>${s.total.toLocaleString('pt-AO')}</td>
                <td><button onclick='Admin.downloadInvoice(${JSON.stringify(s)})'>Baixar</button></td>
            </tr>
        `).join('');
    },

    // Bridging the download function from App logic since standard JSON serialization might miss function ref
    // Bridging the download function from App logic
    downloadInvoice: (invoiceData) => {
        if (window.App && window.App.downloadInvoice) {
            window.App.downloadInvoice(invoiceData);
        } else {
            console.error("App module not loaded");
        }
    }
};

window.App = App;
window.Admin = Admin;

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('products-grid')) {
        App.init();
    } else if (document.getElementById('admin-dashboard')) {
        Admin.init();
    }
});
