/**
 * ═══════════════════════════════════════════════════════════════════════════
 * COMMON COMPONENTS - Reusable UI Building Blocks
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * This folder contains reusable UI components that can be used anywhere
 * in the application. These are the basic building blocks for the UI.
 * 
 * COMPONENTS INCLUDED:
 * ────────────────────
 * • Modal      - Popup dialogs (includes ConfirmModal, AlertModal)
 * • Button     - Clickable buttons with various styles
 * • Card       - Container boxes for content
 * • Input      - Text input fields and textareas
 * • utilities  - Small UI helpers (Badge, Spinner, Tabs, Tooltip)
 * 
 * USAGE EXAMPLE:
 * ──────────────
 *   import { Modal, Button, Card, Input } from '@/components/common';
 *   import { Badge, Spinner } from '@/components/common';
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// MODAL - Popup dialog boxes
// ─────────────────────────────────────────────────────────────────────────────
export {
    default as Modal,        // Main modal component
    ModalHeader,             // Custom header section
    ModalBody,               // Content section
    ModalFooter,             // Footer with buttons
    ConfirmModal,            // Pre-built confirm dialog
    AlertModal               // Pre-built alert dialog
} from './Modal';

// ─────────────────────────────────────────────────────────────────────────────
// BUTTON - Clickable action buttons
// ─────────────────────────────────────────────────────────────────────────────
export { default as Button } from './Button';

// ─────────────────────────────────────────────────────────────────────────────
// CARD - Container boxes for grouping content
// ─────────────────────────────────────────────────────────────────────────────
export {
    default as Card,         // Main card container
    CardHeader,              // Card header section
    CardBody,                // Card content section  
    CardFooter               // Card footer section
} from './Card';

// ─────────────────────────────────────────────────────────────────────────────
// INPUT - Form input fields
// ─────────────────────────────────────────────────────────────────────────────
export {
    default as Input,        // Single-line text input
    Textarea                 // Multi-line text input
} from './Input';

// ─────────────────────────────────────────────────────────────────────────────
// UTILITIES - Small UI helper components
// ─────────────────────────────────────────────────────────────────────────────
export {
    Badge,                   // Status labels/tags
    Spinner,                 // Loading indicator
    Tabs,                    // Tab navigation
    Tooltip                  // Hover tooltips
} from './utilities';

export { default as Logo, Logo as SceneityLogo } from './Logo';

// ─────────────────────────────────────────────────────────────────────────────
// IMPORT ALL STYLES
// ─────────────────────────────────────────────────────────────────────────────
import './Modal/Modal.css';
import './Button/Button.css';
import './Card/Card.css';
import './Input/Input.css';
import './utilities/utilities.css';
import './Logo.css';
