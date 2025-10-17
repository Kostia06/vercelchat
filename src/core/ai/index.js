
class AIChatAssistant {
    constructor(config) {
        this.apiProvider = config.apiProvider;
        this.apiKey = config.apiKey;
        this.model = config.model || 'gpt-3.5-turbo';
        this.appContext = config.appContext || {};
        this.routes = config.routes || [];
        this.customActions = config.customActions || {};
        this.conversationHistory = [];
        this.onNavigate = config.onNavigate || (() => { });
        this.onAction = config.onAction || (() => { });

        // HTML reading configuration
        this.htmlReadingPaths = config.htmlReadingPaths || [];
        this.currentPageUrl = config.currentPageUrl || '';
        this.pageContentRef = null;
    }

    parseDirectories(directories) {
        this.routes = directories.map(dir => ({
            path: dir.path,
            name: dir.name,
            description: dir.description || '',
            type: dir.type
        }));
    }

    setHtmlReadingPaths(paths) {
        this.htmlReadingPaths = paths.map(p =>
            typeof p === 'string' ? new RegExp(p) : p
        );
    }

    isHtmlReadingAllowed(url) {
        if (this.htmlReadingPaths.length === 0) return false;
        return this.htmlReadingPaths.some(pattern => pattern.test(url));
    }

    setPageContentRef(ref) { this.pageContentRef = ref; }

    async getCurrentPageHtml() {
        if (!this.isHtmlReadingAllowed(this.currentPageUrl))
            return null;

        try {
            const element = this.pageContentRef || document.documentElement;
            const html = element.outerHTML;
            return this.sanitizeHtml(html);
        }
        catch (error) {
            console.error('Error reading page content:', error);
            return null;
        }
    }

    sanitizeHtml(html) {
        const temp = document.createElement('div');
        temp.innerHTML = html;

        temp.querySelectorAll('script, style, noscript').forEach(el => el.remove());

        temp.querySelectorAll('*').forEach(el => {
            Array.from(el.attributes).forEach(attr => {
                if (attr.name.startsWith('on') || attr.name.startsWith('data-')) {
                    el.removeAttribute(attr.name);
                }
            });
        });

        return temp.innerHTML.slice(0, 5000);
    }

    async buildSystemPrompt() {
        const routesList = this.routes
            .map(r => `- ${r.path}: ${r.name} (${r.description})`)
            .join('\n');

        const actionsList = Object.keys(this.customActions)
            .map(action => `- ${action}: ${this.customActions[action].description}`)
            .join('\n');

        let htmlContent = '';
        const pageHtml = await this.getCurrentPageHtml();
        if (pageHtml) {
            htmlContent = `\n\nCurrent Page Structure:\n${pageHtml}`;
        }

        return `You are a helpful AI assistant for a web application. Your role is to help users navigate and interact with the app.

Available Routes:
${routesList}

Available Actions:
${actionsList}

App Context:
${JSON.stringify(this.appContext, null, 2)}${htmlContent}

When a user asks to navigate, respond with a JSON block containing:
{"type": "navigation", "route": "/path/to/route", "reason": "explanation"}

When a user asks to perform an action, respond with:
{"type": "action", "action": "actionName", "params": {...}, "reason": "explanation"}

For general questions, respond naturally and helpfully.`;
    }

    async sendMessage(userMessage) {
        this.conversationHistory.push({
            role: 'user',
            content: userMessage
        });

        try {
            const response = await this.callLLM(userMessage);

            this.conversationHistory.push({
                role: 'assistant',
                content: response
            });

            return this.parseResponse(response);
        } catch (error) {
            console.error('Error calling LLM:', error);
            throw error;
        }
    }

    async callLLM(userMessage) {
        if (this.apiProvider === 'openai')
            return this.callOpenAI(userMessage);
        else if (this.apiProvider === 'anthropic')
            return this.callAnthropic(userMessage);
        else
            throw new Error(`Unsupported API provider: ${this.apiProvider}`);
    }

    async callOpenAI(userMessage) {
        const systemPrompt = await this.buildSystemPrompt();

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    ...this.conversationHistory
                ],
                temperature: 0.7,
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    async callAnthropic(userMessage) {
        const systemPrompt = await this.buildSystemPrompt();

        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: this.model,
                max_tokens: 1000,
                system: systemPrompt,
                messages: this.conversationHistory
            })
        });

        if (!response.ok) {
            throw new Error(`Anthropic API error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.content[0].text;
    }

    parseResponse(response) {
        const result = {
            text: response,
            actions: [],
            navigation: null
        };

        const jsonRegex = /\{[\s\S]*?\}/g;
        const matches = response.match(jsonRegex);

        if (matches) {
            matches.forEach(match => {
                try {
                    const parsed = JSON.parse(match);

                    if (parsed.type === 'navigation') {
                        result.navigation = parsed;
                        this.onNavigate(parsed.route);
                    }
                    else if (parsed.type === 'action') {
                        result.actions.push(parsed);
                        this.onAction(parsed.action, parsed.params);
                    }
                }
                catch (e) {
                    console.warn("Not valid JSON, skip")
                }
            });
        }

        return result;
    }

    registerAction(actionName, handler, description) {
        this.customActions[actionName] = {
            handler,
            description
        };
    }

    async executeAction(actionName, params) {
        if (!this.customActions[actionName]) {
            throw new Error(`Action not found: ${actionName}`);
        }

        return await this.customActions[actionName].handler(params);
    }

    clearHistory() { this.conversationHistory = []; }

    getHistory() { return this.conversationHistory; }

    setCurrentPageUrl(url) { this.currentPageUrl = url; }
}

export default AIChatAssistant;
