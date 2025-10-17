
import React, { useState, useRef, useEffect } from 'react';
import './chat.css';

const ChatUI = ({ assistant, options = {} }) => {
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef(null);
    const contentRef = useRef(null);
    const inputRef = useRef(null);

    const defaultOptions = {
        title: 'App Assistant',
        placeholder: 'Ask me anything...',
        position: 'bottom-right',
        width: '350px',
        height: '500px',
        ...options
    };

    // Update assistant's page content reference
    useEffect(() => {
        if (contentRef.current) {
            assistant.setPageContentRef(contentRef.current);
        }
    }, [assistant]);

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Update current page URL on route change
    useEffect(() => {
        const updateUrl = () => {
            assistant.setCurrentPageUrl(window.location.pathname);
        };

        updateUrl();
        window.addEventListener('popstate', updateUrl);
        return () => window.removeEventListener('popstate', updateUrl);
    }, [assistant]);

    const handleSendMessage = async (e) => {
        e.preventDefault();

        const message = inputRef.current?.value.trim();
        if (!message || isLoading) return;

        // Add user message
        setMessages(prev => [...prev, { role: 'user', content: message }]);
        inputRef.current.value = '';
        setIsLoading(true);

        try {
            const response = await assistant.sendMessage(message);

            // Add assistant response
            setMessages(prev => [...prev, { role: 'assistant', content: response.text }]);

            // Add system messages for navigation
            if (response.navigation) {
                setMessages(prev => [...prev, {
                    role: 'system',
                    content: `Navigating to ${response.navigation.route}`
                }]);
            }

            // Add system messages for actions
            if (response.actions.length > 0) {
                response.actions.forEach(action => {
                    setMessages(prev => [...prev, {
                        role: 'system',
                        content: `Executing: ${action.action}`
                    }]);
                });
            }
        } catch (error) {
            setMessages(prev => [...prev, {
                role: 'error',
                content: `Error: ${error.message}`
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClearChat = () => {
        assistant.clearHistory();
        setMessages([]);
    };

    const getPositionClass = () => {
        return `chat-widget--${defaultOptions.position}`;
    };

    return (
        <div
            className={`chat-container ${isMinimized ? 'chat-container--minimized' : ''} ${getPositionClass()}`}
            style={{
                width: defaultOptions.width,
                height: isMinimized ? 'auto' : defaultOptions.height
            }}
            ref={contentRef}
        >
            <div className="chat-widget">
                <div className="chat-header">
                    <h3 className="chat-header__title">{defaultOptions.title}</h3>
                    <div className="chat-header__actions">
                        <button
                            className="chat-header__btn chat-header__btn--clear"
                            onClick={handleClearChat}
                            aria-label="Clear chat"
                            title="Clear chat history"
                        >
                            🗑️
                        </button>
                        <button
                            className="chat-header__btn chat-header__btn--close"
                            onClick={() => setIsMinimized(!isMinimized)}
                            aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
                        >
                            {isMinimized ? '▲' : '−'}
                        </button>
                    </div>
                </div>

                {!isMinimized && (
                    <>
                        <div className="chat-messages">
                            {messages.length === 0 ? (
                                <div className="chat-messages__empty">
                                    <p>Start a conversation with the assistant!</p>
                                </div>
                            ) : (
                                messages.map((msg, idx) => (
                                    <div key={idx} className={`chat-message chat-message--${msg.role}`}>
                                        {msg.role === 'system' && <span className="chat-message__icon">ℹ️</span>}
                                        {msg.content}
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <form onSubmit={handleSendMessage} className="chat-input-area">
                            <input
                                ref={inputRef}
                                type="text"
                                className="chat-input"
                                placeholder={defaultOptions.placeholder}
                                disabled={isLoading}
                                aria-label="Chat message input"
                            />
                            <button
                                type="submit"
                                className="chat-send"
                                disabled={isLoading}
                                aria-label="Send message"
                            >
                                {isLoading ? '...' : 'Send'}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
};

export default ChatUI;
