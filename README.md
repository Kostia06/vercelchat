# AI Chat Assistant

An intelligent chat assistant for your web app. The AI can navigate your site, read page content (with your permission), and execute custom actions.

## Features

- 🤖 AI-powered chat with context awareness
- 🧭 Navigate your app through conversation
- 📖 Reads page HTML to understand context
- 🔧 Execute custom actions via AI commands
- ⚛️ Built for React
- ⚡ Works with OpenAI & Anthropic
- 📱 Responsive & customizable

## Install

```bash
npm install ai-chat-assistant
```

## Quick Start

### React

```jsx
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AIChatAssistant from 'ai-chat-assistant';
import ChatUI from 'ai-chat-assistant/ChatUI';

function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [assistant, setAssistant] = useState(null);

  useEffect(() => {
    const chat = new AIChatAssistant({
      apiProvider: 'openai',
      apiKey: process.env.REACT_APP_OPENAI_API_KEY,
      currentPageUrl: pathname,
      routes: [
        { path: '/home', name: 'Home', description: 'Homepage' },
        { path: '/products', name: 'Products', description: 'Product page' }
      ],
      onNavigate: (route) => navigate(route)
    });

    setAssistant(chat);
  }, [navigate, pathname]);

  return assistant && <ChatUI assistant={assistant} />;
}
```

### Next.js

Create `app/components/ChatAssistant.jsx`:

```jsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import AIChatAssistant from 'ai-chat-assistant';
import ChatUI from 'ai-chat-assistant/ChatUI';

export default function ChatAssistant() {
  const router = useRouter();
  const pathname = usePathname();
  const [assistant, setAssistant] = useState(null);

  useEffect(() => {
    const chat = new AIChatAssistant({
      apiProvider: 'openai',
      apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
      currentPageUrl: pathname,
      routes: [
        { path: '/dashboard', name: 'Dashboard', description: 'Main dashboard' }
      ],
      onNavigate: (route) => router.push(route)
    });

    setAssistant(chat);
  }, [pathname, router]);

  return assistant ? <ChatUI assistant={assistant} /> : null;
}
```

Add to `app/layout.jsx`:

```jsx
import ChatAssistant from './components/ChatAssistant';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <ChatAssistant />
      </body>
    </html>
  );
}
```

## Configuration

```javascript
new AIChatAssistant({
  // Required
  apiProvider: 'openai',              // 'openai' or 'anthropic'
  apiKey: 'your-api-key',             // LLM API key

  // Recommended
  routes: [
    { path: '/page', name: 'Page', description: 'Page description' }
  ],

  // Optional
  model: 'gpt-3.5-turbo',             // LLM model
  appContext: { appName: 'My App' },
  htmlReadingPaths: [/^\/dashboard$/, /^\/products/],  // Regex patterns
  onNavigate: (route) => {},          // Navigation callback
  onAction: (action, params) => {}    // Action callback
});
```

## Allow HTML Reading

Let the AI read specific pages to understand context:

```javascript
const assistant = new AIChatAssistant({
  // ...
  htmlReadingPaths: [
    /^\/dashboard$/,       // Exact path
    /^\/products\/\d+$/,   // Product pages
    /^\/settings.*/        // Settings and subroutes
  ]
});
```

## Custom Actions

```javascript
assistant.registerAction(
  'addToCart',
  async (params) => {
    console.log('Adding:', params.productId, params.quantity);
    return { success: true };
  },
  'Add items to shopping cart'
);
```

The AI will automatically use your actions when appropriate.

## ChatUI Options

```jsx
<ChatUI
  assistant={assistant}
  options={{
    title: 'Assistant',
    position: 'bottom-right',  // bottom-right, bottom-left, top-right, top-left
    width: '380px',
    height: '600px',
    placeholder: 'Ask me anything...'
  }}
/>
```

## Environment Variables

### React (Create React App, Vite)
```
REACT_APP_OPENAI_API_KEY=sk-...
```

### Next.js
```
NEXT_PUBLIC_OPENAI_API_KEY=sk-...
```

## API Reference

### AIChatAssistant

| Method | Description |
|--------|-------------|
| `sendMessage(text)` | Send message to AI |
| `registerAction(name, handler, description)` | Register custom action |
| `setHtmlReadingPaths(paths)` | Set allowed pages for HTML reading |
| `clearHistory()` | Clear conversation |
| `getHistory()` | Get all messages |

## Deploy to Vercel

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repo
4. Add `NEXT_PUBLIC_OPENAI_API_KEY` in Settings → Environment Variables
5. Deploy

## Examples

### Search Products

```javascript
assistant.registerAction(
  'search',
  async (params) => {
    const res = await fetch(`/api/search?q=${params.query}`);
    return res.json();
  },
  'Search for products'
);
```

### Submit Form

```javascript
assistant.registerAction(
  'submitForm',
  async (params) => {
    const res = await fetch('/api/contact', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    return res.json();
  },
  'Submit contact form'
);
```

## Troubleshooting

**Chat not showing?**
- Check that ChatUI component is rendered
- Verify API key is correct

**AI not responding?**
- Check browser console for errors
- Verify API provider and key are correct
- Check network requests are not blocked

**HTML reading not working?**
- Ensure current URL matches a pattern in `htmlReadingPaths`
- Test with `/^\/page$/` first

## Security

HTML reading is **disabled by default**. Only pages you explicitly allow will be read. Scripts and sensitive attributes are automatically removed.

## License

MIT

