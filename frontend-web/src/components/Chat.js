import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getProviderResponse } from '../utils/providerChat';

const socket = io(
  process.env.REACT_APP_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000'
);

function formatBookingSummary(bookings) {
  if (!bookings.length) {
    return 'You do not have any bookings yet. Book a service from the home page to get started.';
  }

  const summary = bookings
    .slice(0, 2)
    .map((booking) => {
      const providerName = booking.providerId?.name || booking.service;
      const bookingDate = booking.date
        ? new Date(booking.date).toLocaleDateString([], {
            day: 'numeric',
            month: 'long',
          })
        : 'a scheduled date';

      return `${providerName} on ${bookingDate}`;
    })
    .join(', ');

  return `You have ${bookings.length} booking${bookings.length > 1 ? 's' : ''}: ${summary}.`;
}

function getSupportResponse(message, bookings) {
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes('booking')) {
    return formatBookingSummary(bookings);
  }

  if (normalizedMessage.includes('time')) {
    return `Current time is ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}.`;
  }

  if (
    normalizedMessage.includes('hello') ||
    normalizedMessage.includes('hi') ||
    normalizedMessage.includes('hey')
  ) {
    return 'Hi! How can I help you today?';
  }

  if (normalizedMessage.includes('service') || normalizedMessage.includes('category')) {
    return 'We offer electricians, plumbers, cleaners, repair experts, AC technicians, and home help services.';
  }

  if (normalizedMessage.includes('price') || normalizedMessage.includes('cost')) {
    return 'Prices start from Rs. 200 depending on the service and provider.';
  }

  return "I'm here to help! Ask about bookings, services, or prices.";
}

function createInitialMessages(provider) {
  if (provider) {
    return [
      {
        sender: provider.name,
        message: `Hi, I'm ${provider.name}. Ask about price, availability, time, or location.`,
        timestamp: new Date().toISOString(),
      },
    ];
  }

  return [
    {
      sender: 'SmartLocal Support',
      message: 'Hello! Ask us anything about bookings or services.',
      timestamp: new Date().toISOString(),
    },
  ];
}

function Chat({
  roomId = 'smartlocal-support',
  bookings = [],
  provider = null,
  title = 'Support Chat',
  subtitle = 'Live Chat',
}) {
  const bottomRef = useRef(null);
  const storedUser = useMemo(() => {
    const value = localStorage.getItem('smartlocal_user');
    return value ? JSON.parse(value) : null;
  }, []);
  const senderName = storedUser?.name || 'Guest User';
  const [messages, setMessages] = useState(() => createInitialMessages(provider));
  const [draft, setDraft] = useState('');

  useEffect(() => {
    setMessages(createInitialMessages(provider));
  }, [provider]);

  useEffect(() => {
    if (provider) {
      return undefined;
    }

    socket.emit('joinRoom', roomId);

    const handleReceiveMessage = (payload) => {
      if (payload.roomId === roomId) {
        setMessages((currentMessages) => [...currentMessages, payload]);
      }
    };

    socket.on('receiveMessage', handleReceiveMessage);

    return () => {
      socket.off('receiveMessage', handleReceiveMessage);
    };
  }, [provider, roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages]);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();

      if (!draft.trim()) {
        return;
      }

      const nextMessage = draft.trim();

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          sender: senderName,
          message: nextMessage,
          timestamp: new Date().toISOString(),
        },
      ]);

      if (!provider) {
        socket.emit('sendMessage', {
          roomId,
          sender: senderName,
          message: nextMessage,
        });
      }

      window.setTimeout(() => {
        const responseMessage = provider
          ? getProviderResponse(nextMessage, provider)
          : getSupportResponse(nextMessage, bookings);

        setMessages((currentMessages) => [
          ...currentMessages,
          {
            sender: provider?.name || 'SmartLocal Support',
            message: responseMessage,
            timestamp: new Date().toISOString(),
          },
        ]);
      }, 250);

      setDraft('');
    },
    [bookings, draft, provider, roomId, senderName]
  );

  return (
    <section className="chat-card">
      <div className="chat-header">
        <div>
          <p className="eyebrow">{subtitle}</p>
          <h3>{title}</h3>
        </div>
        <span className="chat-status-pill">Online now</span>
      </div>

      <div className="chat-messages">
        {messages.map((message, index) => {
          const isOwn = message.sender === senderName;

          return (
            <div
              key={`${message.timestamp}-${index}`}
              className={isOwn ? 'chat-bubble own' : 'chat-bubble'}
            >
              <strong>{message.sender}</strong>
              <p>{message.message}</p>
              <span className="chat-timestamp">
                {new Date(message.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            provider
              ? `Message ${provider.name} about price, time, or availability`
              : 'Ask about bookings, prices, or services'
          }
        />
        <button type="submit" className="btn btn-primary">
          Send
        </button>
      </form>
    </section>
  );
}

export default React.memo(Chat);
