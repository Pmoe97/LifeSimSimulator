/**
 * ModalManager - Unified modal creation and lifecycle management
 * Prevents memory leaks by properly tracking and cleaning up event listeners
 * Integrates with GameStateManager for centralized state tracking
 */

class ModalManager {
  constructor(gameStateManager = null) {
    this.gameStateManager = gameStateManager || window.gameStateManager;
    
    // Modal templates and configurations
    this.templates = new Map();
    
    // Default modal options
    this.defaultOptions = {
      closeOnEscape: true,
      closeOnClickOutside: true,
      showCloseButton: true,
      animated: true,
      overlayColor: 'rgba(0, 0, 0, 0.7)',
      zIndex: 1000,
      className: 'game-modal'
    };
    
    // Global event listener for escape key (single listener for all modals)
    this.globalEscapeHandler = this.globalEscapeHandler.bind(this);
    document.addEventListener('keydown', this.globalEscapeHandler);
    
    console.log("🎭 ModalManager initialized");
  }
  
  /**
   * Create and open a modal
   * @param {string} modalId - Unique identifier for the modal
   * @param {Object} config - Modal configuration
   * @returns {HTMLElement} The created modal element
   */
  create(modalId, config) {
    const options = { ...this.defaultOptions, ...config.options };
    
    // Create modal structure
    const modalElement = this.createModalElement(modalId, config, options);
    
    // Register with GameStateManager if available
    if (this.gameStateManager) {
      this.gameStateManager.openModal(modalId, modalElement, options);
    }
    
    // Apply animations if enabled
    if (options.animated) {
      this.applyOpenAnimation(modalElement);
    }
    
    console.log(`🎭 Modal created: ${modalId}`);
    return modalElement;
  }
  
  /**
   * Create the modal DOM element
   * @param {string} modalId - Modal identifier
   * @param {Object} config - Modal configuration
   * @param {Object} options - Modal options
   * @returns {HTMLElement} Modal element
   */
  createModalElement(modalId, config, options) {
    // Create overlay container
    const overlay = document.createElement('div');
    overlay.id = `${modalId}-overlay`;
    overlay.className = `modal-overlay ${options.className}`;
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: ${options.overlayColor};
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: ${options.zIndex};
      backdrop-filter: blur(2px);
    `;
    
    // Create modal container
    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = `modal-container ${config.className || ''}`;
    modal.style.cssText = `
      background: white;
      border-radius: 8px;
      padding: 20px;
      max-width: 90vw;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3);
      position: relative;
      ${config.style || ''}
    `;
    
    // Add close button if enabled
    if (options.showCloseButton) {
      const closeButton = this.createCloseButton(modalId);
      modal.appendChild(closeButton);
    }
    
    // Add content
    if (config.title) {
      const title = document.createElement('h2');
      title.textContent = config.title;
      title.style.cssText = 'margin-top: 0; margin-bottom: 20px; font-size: 24px;';
      modal.appendChild(title);
    }
    
    // Add main content
    const content = document.createElement('div');
    content.className = 'modal-content';
    
    if (typeof config.content === 'string') {
      content.innerHTML = config.content;
    } else if (config.content instanceof HTMLElement) {
      content.appendChild(config.content);
    } else if (typeof config.content === 'function') {
      const result = config.content();
      if (typeof result === 'string') {
        content.innerHTML = result;
      } else if (result instanceof HTMLElement) {
        content.appendChild(result);
      }
    }
    
    modal.appendChild(content);
    
    // Add action buttons if provided
    if (config.buttons) {
      const buttonContainer = this.createButtonContainer(modalId, config.buttons);
      modal.appendChild(buttonContainer);
    }
    
    // Setup event handlers
    this.setupEventHandlers(overlay, modal, modalId, options);
    
    overlay.appendChild(modal);
    return overlay;
  }
  
  /**
   * Create close button
   * @param {string} modalId - Modal identifier
   * @returns {HTMLElement} Close button element
   */
  createCloseButton(modalId) {
    const closeButton = document.createElement('button');
    closeButton.innerHTML = '✕';
    closeButton.className = 'modal-close-btn';
    closeButton.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      background: rgba(0,0,0,0.1);
      border: none;
      border-radius: 50%;
      width: 30px;
      height: 30px;
      font-size: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    `;
    
    closeButton.addEventListener('click', () => this.close(modalId));
    
    closeButton.addEventListener('mouseenter', () => {
      closeButton.style.background = 'rgba(0,0,0,0.2)';
    });
    
    closeButton.addEventListener('mouseleave', () => {
      closeButton.style.background = 'rgba(0,0,0,0.1)';
    });
    
    return closeButton;
  }
  
  /**
   * Create button container
   * @param {string} modalId - Modal identifier
   * @param {Array} buttons - Button configurations
   * @returns {HTMLElement} Button container element
   */
  createButtonContainer(modalId, buttons) {
    const container = document.createElement('div');
    container.className = 'modal-buttons';
    container.style.cssText = `
      margin-top: 20px;
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    `;
    
    buttons.forEach(buttonConfig => {
      const button = document.createElement('button');
      button.textContent = buttonConfig.text;
      button.className = `modal-btn ${buttonConfig.className || ''}`;
      button.style.cssText = `
        padding: 10px 20px;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        background: ${buttonConfig.primary ? '#4CAF50' : '#ddd'};
        color: ${buttonConfig.primary ? 'white' : '#333'};
        transition: background 0.2s ease;
        ${buttonConfig.style || ''}
      `;
      
      // Add hover effects
      button.addEventListener('mouseenter', () => {
        button.style.background = buttonConfig.primary ? '#45a049' : '#ccc';
      });
      
      button.addEventListener('mouseleave', () => {
        button.style.background = buttonConfig.primary ? '#4CAF50' : '#ddd';
      });
      
      // Add click handler
      button.addEventListener('click', (e) => {
        if (buttonConfig.handler) {
          const result = buttonConfig.handler(e, modalId);
          
          // Auto-close modal unless handler returns false
          if (result !== false && buttonConfig.autoClose !== false) {
            this.close(modalId);
          }
        } else if (buttonConfig.autoClose !== false) {
          this.close(modalId);
        }
      });
      
      container.appendChild(button);
    });
    
    return container;
  }
  
  /**
   * Setup event handlers for modal
   * @param {HTMLElement} overlay - Modal overlay element
   * @param {HTMLElement} modal - Modal container element
   * @param {string} modalId - Modal identifier
   * @param {Object} options - Modal options
   */
  setupEventHandlers(overlay, modal, modalId, options) {
    // Click outside to close
    if (options.closeOnClickOutside) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          this.close(modalId);
        }
      });
    }
    
    // Prevent modal from closing when clicking inside
    modal.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }
  
  /**
   * Global escape key handler
   * @param {KeyboardEvent} e - Keyboard event
   */
  globalEscapeHandler(e) {
    if (e.key === 'Escape' && this.gameStateManager) {
      // Close the most recently opened modal that allows escape
      const activeModals = Array.from(this.gameStateManager.getState('activeModals'));
      if (activeModals.length > 0) {
        const lastModal = activeModals[activeModals.length - 1];
        const modalData = this.gameStateManager.modalRegistry.get(lastModal);
        
        if (modalData && modalData.options.closeOnEscape !== false) {
          this.close(lastModal);
        }
      }
    }
  }
  
  /**
   * Apply opening animation to modal
   * @param {HTMLElement} modalElement - Modal element to animate
   */
  applyOpenAnimation(modalElement) {
    const modal = modalElement.querySelector('.modal-container');
    
    // Set initial state
    modalElement.style.opacity = '0';
    modal.style.transform = 'scale(0.7) translateY(-20px)';
    modal.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
    modalElement.style.transition = 'opacity 0.3s ease';
    
    // Trigger animation
    requestAnimationFrame(() => {
      modalElement.style.opacity = '1';
      modal.style.transform = 'scale(1) translateY(0)';
    });
  }
  
  /**
   * Apply closing animation to modal
   * @param {HTMLElement} modalElement - Modal element to animate
   * @returns {Promise} Promise that resolves when animation completes
   */
  applyCloseAnimation(modalElement) {
    return new Promise((resolve) => {
      const modal = modalElement.querySelector('.modal-container');
      
      modalElement.style.transition = 'opacity 0.2s ease';
      modal.style.transition = 'all 0.2s ease';
      
      modalElement.style.opacity = '0';
      modal.style.transform = 'scale(0.9) translateY(-10px)';
      
      setTimeout(resolve, 200);
    });
  }
  
  /**
   * Close a modal
   * @param {string} modalId - Modal identifier
   * @param {boolean} animated - Whether to use closing animation
   */
  async close(modalId, animated = true) {
    if (this.gameStateManager) {
      const modalData = this.gameStateManager.modalRegistry.get(modalId);
      
      if (modalData && animated && modalData.options.animated) {
        await this.applyCloseAnimation(modalData.element);
      }
      
      // Let GameStateManager handle the actual cleanup
      this.gameStateManager.closeModal(modalId);
    } else {
      // Fallback if no GameStateManager
      const modalElement = document.getElementById(`${modalId}-overlay`);
      if (modalElement && modalElement.parentNode) {
        modalElement.parentNode.removeChild(modalElement);
      }
    }
    
    console.log(`🎭 Modal closed: ${modalId}`);
  }
  
  /**
   * Check if a modal is open
   * @param {string} modalId - Modal identifier
   * @returns {boolean} Whether the modal is open
   */
  isOpen(modalId) {
    if (this.gameStateManager) {
      return this.gameStateManager.getState('activeModals').has(modalId);
    }
    
    return !!document.getElementById(`${modalId}-overlay`);
  }
  
  /**
   * Close all open modals
   */
  closeAll() {
    if (this.gameStateManager) {
      this.gameStateManager.closeAllModals();
    } else {
      // Fallback cleanup
      const modals = document.querySelectorAll('.modal-overlay');
      modals.forEach(modal => {
        if (modal.parentNode) {
          modal.parentNode.removeChild(modal);
        }
      });
    }
    
    console.log("🎭 All modals closed");
  }
  
  /**
   * Register a modal template for reuse
   * @param {string} templateName - Template identifier
   * @param {Object} template - Template configuration
   */
  registerTemplate(templateName, template) {
    this.templates.set(templateName, template);
    console.log(`📋 Modal template registered: ${templateName}`);
  }
  
  /**
   * Create modal from template
   * @param {string} templateName - Template identifier
   * @param {string} modalId - Modal identifier
   * @param {Object} data - Data to populate template
   * @param {Object} overrides - Option overrides
   * @returns {HTMLElement} Created modal element
   */
  createFromTemplate(templateName, modalId, data = {}, overrides = {}) {
    const template = this.templates.get(templateName);
    if (!template) {
      throw new Error(`Modal template not found: ${templateName}`);
    }
    
    // Merge template with data and overrides
    const config = {
      ...template,
      ...overrides,
      content: typeof template.content === 'function' ? template.content(data) : template.content
    };
    
    return this.create(modalId, config);
  }
  
  /**
   * Cleanup method - removes global event listeners
   */
  destroy() {
    document.removeEventListener('keydown', this.globalEscapeHandler);
    this.closeAll();
    console.log("🎭 ModalManager destroyed");
  }
}

// Common modal templates
const commonModalTemplates = {
  confirmation: {
    title: 'Confirm Action',
    content: (data) => `<p>${data.message || 'Are you sure?'}</p>`,
    buttons: [
      {
        text: 'Cancel',
        handler: (e, modalId) => false // Don't auto-close, handled manually
      },
      {
        text: 'Confirm',
        primary: true,
        handler: (e, modalId) => {
          if (data.onConfirm) data.onConfirm();
          return true; // Auto-close
        }
      }
    ],
    options: {
      className: 'confirmation-modal'
    }
  },
  
  info: {
    title: 'Information',
    content: (data) => `<p>${data.message || 'Information'}</p>`,
    buttons: [
      {
        text: 'OK',
        primary: true
      }
    ],
    options: {
      className: 'info-modal'
    }
  },
  
  loading: {
    title: null,
    content: (data) => `
      <div style="text-align: center; padding: 20px;">
        <div style="margin-bottom: 20px; font-size: 18px;">${data.message || 'Loading...'}</div>
        <div style="border: 3px solid #f3f3f3; border-top: 3px solid #4CAF50; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto;"></div>
      </div>
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `,
    options: {
      showCloseButton: false,
      closeOnEscape: false,
      closeOnClickOutside: false,
      className: 'loading-modal'
    }
  }
};

// Helper functions for common modal operations
const ModalHelpers = {
  confirm: (message, onConfirm, onCancel) => {
    const modalManager = window.modalManager || new ModalManager();
    return modalManager.createFromTemplate('confirmation', 'confirm-modal', {
      message,
      onConfirm,
      onCancel
    });
  },
  
  info: (message, title = 'Information') => {
    const modalManager = window.modalManager || new ModalManager();
    return modalManager.createFromTemplate('info', 'info-modal', {
      message,
      title
    });
  },
  
  loading: (message = 'Loading...') => {
    const modalManager = window.modalManager || new ModalManager();
    return modalManager.createFromTemplate('loading', 'loading-modal', {
      message
    });
  }
};

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ModalManager, commonModalTemplates, ModalHelpers };
} else {
  window.ModalManager = ModalManager;
  window.commonModalTemplates = commonModalTemplates;
  window.ModalHelpers = ModalHelpers;
}
