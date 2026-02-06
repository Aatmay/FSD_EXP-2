let contacts = [];
let editingIndex = -1;
let currentMessageRecipient = null;

// DOM references
const form = document.getElementById("contactForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const contactsList = document.getElementById("contactsList");
const contactCount = document.getElementById("contactCount");
const searchInput = document.getElementById("searchInput");
const submitBtn = document.getElementById("submitBtn");

// Modal references
const messageModal = document.getElementById("messageModal");
const closeModal = document.getElementById("closeModal");
const cancelMessage = document.getElementById("cancelMessage");
const sendMessage = document.getElementById("sendMessage");
const recipientName = document.getElementById("recipientName");
const messageSubject = document.getElementById("messageSubject");
const messageBody = document.getElementById("messageBody");

// Load from localStorage
function loadContacts() {
    const stored = localStorage.getItem("contacts");
    if (stored) {
        contacts = JSON.parse(stored);
        renderContacts();
    }
}

function saveContacts() {
    localStorage.setItem("contacts", JSON.stringify(contacts));
}

// Validation
function validateForm() {
    let valid = true;

    [nameInput, emailInput, phoneInput].forEach(input => {
        input.classList.remove("error");
        document.getElementById(input.id + "Error").style.display = "none";
    });

    if (!nameInput.value.trim()) {
        showError(nameInput);
        valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailInput.value.trim() || !emailRegex.test(emailInput.value.trim())) {
        showError(emailInput);
        valid = false;
    }

    if (!phoneInput.value.trim()) {
        showError(phoneInput);
        valid = false;
    }

    return valid;
}

function showError(input) {
    input.classList.add("error");
    document.getElementById(input.id + "Error").style.display = "block";
}

// Submit
form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validateForm()) return;

    const contact = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim()
    };

    if (editingIndex >= 0) {
        contacts[editingIndex] = contact;
        editingIndex = -1;
        submitBtn.innerHTML = '<span>➕ Add Contact</span>';
    } else {
        contacts.push(contact);
    }

    saveContacts();
    renderContacts();
    form.reset();
    
    // Show success message
    showNotification(editingIndex >= 0 ? 'Contact updated successfully!' : 'Contact added successfully!');
});

// Render
function renderContacts(list = contacts) {
    contactCount.textContent = list.length;
    contactsList.innerHTML = "";

    list.forEach((contact, index) => {
        const actualIndex = contacts.indexOf(contact);

        const div = document.createElement("div");
        div.className = "contact-item";

        div.innerHTML = `
            <div class="contact-info">
                <div>👤 ${escapeHtml(contact.name)}</div>
                <div>📧 ${escapeHtml(contact.email)}</div>
                <div>📱 ${escapeHtml(contact.phone)}</div>
            </div>
            <div class="contact-actions">
                <button class="btn btn-message" data-index="${actualIndex}">
                    💬 Message
                </button>
                <button class="btn btn-edit" data-index="${actualIndex}">
                    ✏️ Edit
                </button>
                <button class="btn btn-delete" data-index="${actualIndex}">
                    🗑️ Delete
                </button>
            </div>
        `;

        contactsList.appendChild(div);
    });
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Contact actions
contactsList.addEventListener("click", (e) => {
    const index = e.target.dataset.index;
    if (index === undefined) return;

    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.classList.contains("btn-edit")) {
        editContact(Number(index));
    }

    if (btn.classList.contains("btn-delete")) {
        deleteContact(Number(index));
    }

    if (btn.classList.contains("btn-message")) {
        openMessageModal(Number(index));
    }
});

function deleteContact(index) {
    if (!confirm(`Delete ${contacts[index].name}?`)) return;

    contacts.splice(index, 1);
    saveContacts();
    renderContacts();

    // Reset form if deleting edited contact
    if (editingIndex === index) {
        editingIndex = -1;
        submitBtn.innerHTML = '<span>➕ Add Contact</span>';
        form.reset();
    }
    
    showNotification('Contact deleted successfully!');
}

function editContact(index) {
    const c = contacts[index];
    nameInput.value = c.name;
    emailInput.value = c.email;
    phoneInput.value = c.phone;
    editingIndex = index;
    submitBtn.innerHTML = '<span>💾 Update Contact</span>';
    
    // Scroll to form
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Search
searchInput.addEventListener("input", e => {
    const term = e.target.value.toLowerCase();
    const filtered = contacts.filter(c =>
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term)
    );
    renderContacts(filtered);
});

// Message Modal Functions
function openMessageModal(index) {
    currentMessageRecipient = contacts[index];
    recipientName.textContent = currentMessageRecipient.name;
    messageSubject.value = '';
    messageBody.value = '';
    messageModal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeMessageModal() {
    messageModal.classList.remove('show');
    currentMessageRecipient = null;
    document.body.style.overflow = 'auto';
}

// Modal event listeners
closeModal.addEventListener('click', closeMessageModal);
cancelMessage.addEventListener('click', closeMessageModal);

// Close modal when clicking outside
messageModal.addEventListener('click', (e) => {
    if (e.target === messageModal) {
        closeMessageModal();
    }
});

// Send message
sendMessage.addEventListener('click', () => {
    const subject = messageSubject.value.trim();
    const body = messageBody.value.trim();

    if (!subject || !body) {
        alert('Please enter both subject and message!');
        return;
    }

    // Create Gmail compose link
    const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(currentMessageRecipient.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    // Open Gmail in new tab
    window.open(gmailLink, '_blank');
    
    // Close modal
    closeMessageModal();
    
    showNotification(`Message sent to ${currentMessageRecipient.name}!`);
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Escape to close modal
    if (e.key === 'Escape' && messageModal.classList.contains('show')) {
        closeMessageModal();
    }
});

// Notification system
function showNotification(message) {
    // Remove existing notification if any
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 2000;
        font-weight: 600;
        animation: slideInRight 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add notification animations to CSS dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize
loadContacts();