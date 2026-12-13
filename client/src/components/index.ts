/**
 * ═══════════════════════════════════════════════════════════════════════════
 *                         COMPONENTS INDEX
 *                    Central Export Point for All Components
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * This file exports all components from a single location.
 * Import from here for convenient access to any component.
 * 
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │                        FOLDER STRUCTURE                                  │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │                                                                          │
 * │  components/                                                             │
 * │  ├── common/         → Reusable UI components (Button, Modal, etc.)     │
 * │  ├── features/       → Feature-specific components                      │
 * │  │   ├── chat/       → Chat interface components                        │
 * │  │   └── panels/     → Side panel components                            │
 * │  ├── layout/         → Layout components (Sidebar)                      │
 * │  └── Chat/           → [Source] Chat component files                    │
 * │                                                                          │
 * └─────────────────────────────────────────────────────────────────────────┘
 * 
 * USAGE:
 * ──────
 *   // Import specific components
 *   import { Modal, Button, Sidebar } from './components';
 *   
 *   // Or import from specific folders
 *   import { Button } from './components/common';
 *   import { ProfilePanel } from './components/features/panels';
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */


// ═══════════════════════════════════════════════════════════════════════════
// COMMON UI COMPONENTS
// Basic building blocks used throughout the app
// ═══════════════════════════════════════════════════════════════════════════
export {
    // Modal components
    Modal,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ConfirmModal,
    AlertModal,

    // Form components
    Button,
    Input,
    Textarea,

    // Container components
    Card,
    CardHeader,
    CardBody,
    CardFooter,

    // Utility components
    Badge,
    Spinner,
    Tabs,
    Tooltip
} from './common';


// ═══════════════════════════════════════════════════════════════════════════
// FEATURE COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════════════════
// LAYOUT COMPONENTS
// Components that define page structure
// ═══════════════════════════════════════════════════════════════════════════
export { Sidebar } from './layout';


// ═══════════════════════════════════════════════════════════════════════════
// AUTH COMPONENTS
// Authentication and route protection
// ═══════════════════════════════════════════════════════════════════════════
export { default as ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';


// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENTS (Direct exports)
// Primary application components
// ═══════════════════════════════════════════════════════════════════════════
// Chat has been moved to pages/ChatPage.jsx

