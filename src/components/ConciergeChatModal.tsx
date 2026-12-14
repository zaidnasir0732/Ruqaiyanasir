import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  modelUsed?: string;
}

const DEFAULT_GREETING: ChatMessage = {
  id: 'greet_0',
  role: 'model',
  content:
    'Adab! I am Chef Ruqaiya, your royal culinary concierge. Are you craving our slow-cooked Awadhi Chicken Biryani sealed with Kashmiri saffron, or would you like recommendations for tonight’s Delhi dastarkhwan?',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  modelUsed: 'gemini-4-hydrogen',
};

const SUGGESTED_QUESTIONS = [
  'What dishes pair best with melt-in-mouth Galouti Kebabs?',
  'Suggest a royal dinner feast for 4 guests with mild spice.',
  'What is the secret behind your 18-hour slow-cooked Dal Makhani?',
  'Do you deliver to Greater Kailash in South Delhi tonight?',
];

export function ConciergeChatModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { showToast, addToCart, menuItems } = useStore();

  const [activeTab, setActiveTab] = useState<'chat' | 'research'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([DEFAULT_GREETING]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [taskType, setTaskType] = useState<'general' | 'reasoning' | 'fast'>('general');

  // Voice conversation states
  const [isListening, setIsListening] = useState(false);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Deep research states
  const [researchTopic, setResearchTopic] = useState(
    'The 250-year royal lineage and spice chemistry of Awadhi Dum Pukht cuisine'
  );
  const [researchResult, setResearchResult] = useState<string | null>(null);
  const [isResearching, setIsResearching] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  // Initialize Speech Recognition for Voice Conversations
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN'; // Indian English for authentic food names

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        setIsListening(false);
        // Automatically send voice query
        handleSend(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Text-To-Speech for Chef voice
  const speakChefResponse = (text: string) => {
    if (!autoSpeakReplies || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      // Clean markdown tags for natural speech
      const clean = text.replace(/[*_#`[\]()]/g, '');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'en-IN';
      utterance.rate = 1.0;
      utterance.pitch = 1.05;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore
    }
  };

  const toggleVoiceListen = () => {
    if (!recognitionRef.current) {
      showToast('Voice recognition is not supported in this browser.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          taskType,
        }),
      });

      if (!response.ok) {
        throw new Error('Chef Ruqaiya AI server error');
      }

      const data = await response.json();
      const chefReply = data.reply || 'Shukriya for your inquiry!';

      const modelMsg: ChatMessage = {
        id: `chef_${Date.now()}`,
        role: 'model',
        content: chefReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.model || 'gemini-4-hydrogen',
      };

      setMessages((prev) => [...prev, modelMsg]);
      speakChefResponse(chefReply);
    } catch (err: any) {
      const fallbackMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        role: 'model',
        content:
          'Adab! I am pleased to assist you. Our Biryani and Galouti Kebabs are prepared fresh daily. You can browse our full menu and order directly anytime.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunResearch = async () => {
    if (!researchTopic.trim() || isResearching) return;
    setIsResearching(true);
    setResearchResult(null);

    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: researchTopic.trim() }),
      });
      const data = await res.json();
      setResearchResult(data.report || data.summary || 'Research briefing generated.');
    } catch (err: any) {
      showToast('Research inquiry failed. Please try again.');
    } finally {
      setIsResearching(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-light-surface-container dark:bg-dark-surface-container max-w-2xl w-full h-[88vh] max-h-[720px] flex flex-col rounded-xl border border-champagne-gold shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-gutter-md sm:p-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md bg-light-surface-container-high dark:bg-dark-surface-container-high">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full border border-champagne-gold flex items-center justify-center bg-champagne-gold/15 text-light-primary dark:text-dark-primary shrink-0">
              <span className="material-symbols-outlined text-title-lg">restaurant_menu</span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Chef Ruqaiya Concierge
                </h2>
                <span className="text-label-xs font-mono px-2 py-0.5 rounded-full bg-champagne-gold/20 text-light-primary dark:text-dark-primary border border-champagne-gold/40">
                  Gemini AI
                </span>
              </div>
              <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Live Mughlai culinary pairing, spice advice &amp; voice conversation.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio Voice Toggle */}
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) {
                  window.speechSynthesis.cancel();
                  setIsSpeaking(false);
                }
                setAutoSpeakReplies((s) => !s);
              }}
              className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer transition ${
                autoSpeakReplies
                  ? 'border-champagne-gold text-champagne-gold bg-champagne-gold/10'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant'
              }`}
              title={autoSpeakReplies ? 'Mute Chef Voice' : 'Enable Voice Replies'}
            >
              <span className="material-symbols-outlined text-title-sm">
                {autoSpeakReplies ? (isSpeaking ? 'volume_up' : 'volume_down') : 'volume_off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition shrink-0"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher: Live Concierge vs Deep Culinary Research */}
        <div className="flex items-center border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-1.5 py-2.5 px-3 font-body text-label-md cursor-pointer transition border-b-2 ${
              activeTab === 'chat'
                ? 'border-champagne-gold text-light-primary dark:text-dark-primary font-semibold'
                : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-sm">chat</span>
            Live Culinary Chat &amp; Voice
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('research')}
            className={`flex items-center gap-1.5 py-2.5 px-3 font-body text-label-md cursor-pointer transition border-b-2 ${
              activeTab === 'research'
                ? 'border-champagne-gold text-light-primary dark:text-dark-primary font-semibold'
                : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-sm">search_spark</span>
            Deep Recipe &amp; Spice Archive
          </button>

          {/* Model selection chip */}
          {activeTab === 'chat' && (
            <div className="ml-auto hidden sm:flex items-center gap-1">
              <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Model:
              </span>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as any)}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded px-2 py-0.5 text-body-xs text-light-primary dark:text-dark-primary focus:outline-none"
              >
                <option value="general">gemini-4-hydrogen (Balanced)</option>
                <option value="reasoning">gemini-4-carbon (Deep Reasoning)</option>
                <option value="fast">gemini-3.5-flash-lite (Fast)</option>
              </select>
            </div>
          )}
        </div>

        {/* Tab 1: Live Chat & Voice Conversations */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col min-h-0 bg-light-surface dark:bg-dark-surface">
            {/* Scrollable messages container */}
            <div className="flex-1 overflow-y-auto p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 max-w-[85%] ${
                      isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                    }`}
                  >
                    {!isUser && (
                      <span className="w-8 h-8 rounded-full border border-champagne-gold/70 flex items-center justify-center bg-champagne-gold/10 text-champagne-gold shrink-0 text-xs">
                        👑
                      </span>
                    )}

                    <div className="flex flex-col gap-1">
                      <div
                        className={`p-3.5 rounded-xl text-body-md ${
                          isUser
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-tr-xs shadow-xs'
                            : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface rounded-tl-xs'
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                      </div>

                      <div className="flex items-center gap-2 px-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
                        <span>{m.timestamp}</span>
                        {!isUser && m.modelUsed && <span>&bull; {m.modelUsed}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="mr-auto flex items-center gap-2 text-body-sm text-light-primary dark:text-dark-primary p-2 bg-light-surface-container dark:bg-dark-surface-container rounded-lg border border-champagne-gold/40 animate-pulse">
                  <span className="material-symbols-outlined text-sm animate-spin">
                    progress_activity
                  </span>
                  <span>Chef Ruqaiya is crafting culinary advice...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Pills */}
            <div className="px-gutter-md py-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-2 overflow-x-auto bg-light-surface-container-low dark:bg-dark-surface-container-low">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="whitespace-nowrap px-3 py-1 rounded-full text-label-xs bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold text-light-on-surface dark:text-dark-on-surface cursor-pointer shrink-0 transition"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Form with Voice Button */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center gap-2"
            >
              {/* Voice Conversation Mic Button */}
              <button
                type="button"
                onClick={toggleVoiceListen}
                className={`w-11 h-11 rounded-md border flex items-center justify-center cursor-pointer transition shrink-0 ${
                  isListening
                    ? 'bg-light-error text-light-on-error border-light-error animate-pulse'
                    : 'border-champagne-gold/60 text-champagne-gold hover:bg-champagne-gold/15'
                }`}
                title={isListening ? 'Listening to your voice...' : 'Speak to Chef Ruqaiya (Voice Mode)'}
              >
                <span className="material-symbols-outlined text-title-md">
                  {isListening ? 'mic' : 'mic_none'}
                </span>
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  isListening
                    ? 'Listening... speak your Mughlai food question'
                    : 'Ask Chef Ruqaiya about dishes, pairings, catering...'
                }
                className="flex-1 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2.5 text-body-md focus:border-champagne-gold focus:outline-none"
              />

              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="px-4 py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-label-md hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
              >
                Send
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Autonomous Deep Recipe & Spice Research */}
        {activeTab === 'research' && (
          <div className="flex-1 flex flex-col min-h-0 p-gutter-md sm:p-gutter-lg overflow-y-auto gap-gutter-md bg-light-surface dark:bg-dark-surface">
            <div>
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Autonomous Deep Culinary Research
              </h3>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Synthesizes historical texts, royal archives, and culinary science behind Awadhi, Shahjahanabad, and Mughlai slow-cooking traditions.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-label-sm font-semibold">Research Topic or Query</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={researchTopic}
                  onChange={(e) => setResearchTopic(e.target.value)}
                  placeholder="e.g. Origin of Galouti kebabs for toothless Nawab Asad-ud-Daula"
                  className="flex-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-md focus:border-champagne-gold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRunResearch}
                  disabled={isResearching}
                  className="px-5 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-label-md hover:opacity-90 disabled:opacity-40 cursor-pointer transition shrink-0"
                >
                  {isResearching ? 'Synthesizing...' : 'Run Deep Research'}
                </button>
              </div>
            </div>

            {/* Quick preset topics */}
            <div className="flex flex-wrap gap-2 text-label-xs">
              <span className="text-light-on-surface-variant self-center">Popular Archives:</span>
              {[
                'Melt-in-mouth Galouti Kebab 160-spice potli secret',
                'Dum Pukht Basmati thermodynamics & kewra water',
                'Evolution of Delhi Butter Chicken in Daryaganj 1947',
              ].map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setResearchTopic(t);
                  }}
                  className="px-2.5 py-1 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold cursor-pointer"
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Results display */}
            {isResearching && (
              <div className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold/50 flex flex-col items-center justify-center gap-3 text-center">
                <span className="material-symbols-outlined text-headline-lg text-champagne-gold animate-spin">
                  hourglass_top
                </span>
                <p className="font-headline text-title-md">
                  Conducting autonomous deep culinary research...
                </p>
                <p className="text-body-sm text-light-on-surface-variant max-w-md">
                  Analyzing ancient recipes, spice chemistry, and Awadhi royal kitchen manuscripts.
                </p>
              </div>
            )}

            {researchResult && !isResearching && (
              <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-champagne-gold/60 flex flex-col gap-3 leading-relaxed">
                <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
                  <span className="font-headline text-title-md text-champagne-gold">
                    Research Briefing Report
                  </span>
                  <span className="text-label-xs font-mono text-light-on-surface-variant">
                    Archived &bull; Gemini Autonomous Research
                  </span>
                </div>
                <div className="text-body-md whitespace-pre-wrap font-body text-light-on-surface dark:text-dark-on-surface">
                  {researchResult}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
