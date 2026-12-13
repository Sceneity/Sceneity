# 📁 Sceneity Client - Source Code Structure

## Overview

This is the React.js client application for Sceneity.

```
src/
│
├── 📂 components/      → UI Components
│   ├── common/         → Reusable UI (buttons, modals, inputs)
│   ├── features/       → Feature components (chat, agent, builder)
│   ├── layout/         → Layout components (sidebar)
│   └── index.js        → All exports from components
│
├── 📂 pages/           → Full Page Components
│   ├── AuthPage.jsx    → Login/Signup page
│   ├── Pricing.jsx     → Pricing plans page
│   ├── ShopPage.jsx    → Shopping assistant page
│   └── legal/          → Legal pages (privacy, terms)
│
├── 📂 hooks/           → Custom React Hooks
│   ├── useChat.js      → Chat state management
│   ├── useAgent.js     → AI agent management
│   └── useWebSocket.js → WebSocket connection
│
├── 📂 services/        → API Services
│   ├── authService.js  → Authentication
│   ├── conversationService.js → Chat operations
│   ├── billingService.js → Credits & payments
│   └── socketService.js → Real-time connection
│
├── 📂 config/          → Configuration
│   └── pricing.js      → Pricing plans config
│
├── 📂 features/        → Studio pages (audio, video, image, create)
│   └── */              → Feature modules with local components & hooks
│
├── 📂 utils/           → Shared helpers (API base URL, sidebar toggle)
│   ├── api.js
│   ├── togglePageSidebar.js
│   └── index.js
│
├── 📄 App.jsx          → Main app with routes
├── 📄 main.jsx         → Entry point
└── 📄 index.css        → Global styles
```

---

## Quick Start

### Import Components
```javascript
// From components
import { Modal, Button, Sidebar } from './components';

// From features  
import { ProfilePanel } from './components/features/panels';
```

### Use Hooks
```javascript
import { useChat, useAgent } from './hooks';

const { messages, sendMessage } = useChat();
```

### Use Services
```javascript
import authService from './services/authService';

await authService.login(email, password);
```

---

## File Naming Convention

- **Components**: `PascalCase.jsx` (e.g., `Sidebar.jsx`)
- **Hooks**: `camelCase.js` starting with "use" (e.g., `useChat.js`)
- **Services**: `camelCase.js` ending with "Service" (e.g., `authService.js`)
- **Styles**: Same name as component `.css` (e.g., `Sidebar.css`)

---

## Comments in Files

Each folder's `index.js` file contains:
- Description of what the folder contains
- List of components/functions exported
- Usage examples

Look for `═══` header comments in index files for documentation.
