import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'react-router-dom';

export type PageContext = 'dashboard' | 'quotes' | 'business_cases' | 'projects' | 'chat_history' | 'marketplace';

export interface BoBoMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  context?: PageContext;
  created_at: string;
}

interface FilterAction {
  type: 'filter';
  filterType: string;
  filterValue: string;
}

interface BoBoContextValue {
  messages: BoBoMessage[];
  isLoading: boolean;
  currentContext: PageContext;
  setCurrentContext: (context: PageContext) => void;
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
  sendMessage: (content: string) => Promise<{ action?: FilterAction } | null>;
  startNewChat: () => void;
  clearHistory: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onFilterAction?: (action: FilterAction) => void;
  setOnFilterAction: (handler: ((action: FilterAction) => void) | undefined) => void;
}

const BoBoContext = createContext<BoBoContextValue | null>(null);

const INITIAL_MESSAGE: BoBoMessage = {
  id: 'initial',
  role: 'assistant',
  content: "Hi! I'm BoBo, your AI technology advisor. How can I help you today?",
  created_at: new Date().toISOString(),
};

const getContextFromPath = (pathname: string): PageContext => {
  if (pathname.includes('/quotes')) return 'quotes';
  if (pathname.includes('/business-cases')) return 'business_cases';
  if (pathname.includes('/projects')) return 'projects';
  if (pathname.includes('/chat-history')) return 'chat_history';
  if (pathname.includes('/marketplace')) return 'marketplace';
  return 'dashboard';
};

const getSystemPromptForContext = (context: PageContext): string => {
  const basePrompt = `You are BoBo AI, NXT's intelligent technology advisor. You help users find technology products, create quotes, generate business cases, and manage projects. Be concise and helpful.`;

  const contextPrompts: Record<PageContext, string> = {
    dashboard: `${basePrompt} The user is on the dashboard. Provide general assistance and help them navigate to specific features.`,
    
    quotes: `${basePrompt} The user is on the Quotes page. Help them:
- Search for specific quotes (e.g., "show me Dell quotes", "find laptop quotes")
- Filter by vendor, price range, or status
- Compare quotes
When they ask to search or filter, extract the search term and respond naturally.`,
    
    business_cases: `${basePrompt} The user is on the Business Cases page. Help them:
- Search for business cases by project name or keyword
- Filter by status (draft, submitted, approved, rejected)
- Find high ROI cases
When they ask to search or filter, extract the search term and respond naturally.`,
    
    projects: `${basePrompt} The user is on the Projects page. Help them:
- Search for projects by name
- Filter by status (active, pending, completed)
- Find projects by department
When they ask to search or filter, extract the search term and respond naturally.`,
    
    chat_history: `${basePrompt} The user is viewing their chat history. Help them find specific conversations.`,
    
    marketplace: `${basePrompt} The user is browsing the marketplace. Help them find and compare products.`,
  };

  return contextPrompts[context] || basePrompt;
};

export function BoBoProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<BoBoMessage[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentContext, setCurrentContext] = useState<PageContext>('dashboard');
  const [isExpanded, setIsExpanded] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onFilterAction, setOnFilterAction] = useState<((action: FilterAction) => void) | undefined>();
  
  const { toast } = useToast();
  const location = useLocation();

  // Update context based on current route
  useEffect(() => {
    const newContext = getContextFromPath(location.pathname);
    setCurrentContext(newContext);
  }, [location.pathname]);

  // Load conversation on mount
  useEffect(() => {
    loadConversation();
  }, []);

  // Auto-save conversation when messages change
  useEffect(() => {
    if (messages.length > 1) {
      const timeout = setTimeout(() => {
        saveConversation();
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [messages]);

  const loadConversation = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Load most recent conversation
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', session.user.id)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        const conv = data[0];
        const parsedMessages = conv.messages as unknown as BoBoMessage[];
        if (parsedMessages && parsedMessages.length > 0) {
          // Convert old format to new format if needed
          const formattedMessages = parsedMessages.map((msg, index) => ({
            ...msg,
            id: msg.id || `msg-${index}`,
            created_at: msg.created_at || new Date().toISOString(),
          }));
          setMessages(formattedMessages);
          setConversationId(conv.id);
        }
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  const saveConversation = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || messages.length <= 1) return;

      if (conversationId) {
        await supabase
          .from('conversations')
          .update({
            messages: messages as unknown as any,
            updated_at: new Date().toISOString(),
          })
          .eq('id', conversationId);
      } else {
        const { data, error } = await supabase
          .from('conversations')
          .insert({
            user_id: session.user.id,
            messages: messages as unknown as any,
          })
          .select('id')
          .single();

        if (!error && data) {
          setConversationId(data.id);
        }
      }
    } catch (error) {
      console.error('Error saving conversation:', error);
    }
  };

  const sendMessage = useCallback(async (content: string): Promise<{ action?: FilterAction } | null> => {
    if (!content.trim() || isLoading) return null;

    setIsLoading(true);

    const userMessage: BoBoMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      context: currentContext,
      created_at: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);

    try {
      // Build messages for API
      const apiMessages = newMessages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // Add system prompt
      const systemPrompt = getSystemPromptForContext(currentContext);

      const { data, error } = await supabase.functions.invoke('bobo-chat', {
        body: { 
          messages: apiMessages,
          systemPrompt,
        },
      });

      if (error) throw error;

      const assistantMessage: BoBoMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.response,
        context: currentContext,
        created_at: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Detect filter intent from user message
      const filterAction = detectFilterIntent(content, currentContext);
      if (filterAction && onFilterAction) {
        onFilterAction(filterAction);
        return { action: filterAction };
      }

      return null;
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [messages, currentContext, isLoading, toast, onFilterAction]);

  const detectFilterIntent = (message: string, context: PageContext): FilterAction | null => {
    const lowerMessage = message.toLowerCase();
    
    // Common filter patterns
    const patterns = [
      { regex: /show\s+(?:me\s+)?(?:all\s+)?(\w+)\s+quotes?/i, type: 'vendor' },
      { regex: /find\s+(\w+)\s+quotes?/i, type: 'vendor' },
      { regex: /search\s+(?:for\s+)?["']?([^"']+)["']?/i, type: 'search' },
      { regex: /filter\s+(?:by\s+)?(\w+)/i, type: 'status' },
      { regex: /show\s+(\w+)\s+projects?/i, type: 'status' },
      { regex: /show\s+(\w+)\s+(?:business\s+)?cases?/i, type: 'status' },
    ];

    for (const pattern of patterns) {
      const match = lowerMessage.match(pattern.regex);
      if (match && match[1]) {
        return {
          type: 'filter',
          filterType: pattern.type,
          filterValue: match[1].trim(),
        };
      }
    }

    // If it's a simple search query (no command words), treat as search
    if (context !== 'dashboard' && !lowerMessage.includes('create') && !lowerMessage.includes('generate')) {
      const words = message.trim().split(/\s+/);
      if (words.length <= 3 && words.every(w => /^[a-zA-Z0-9]+$/.test(w))) {
        return {
          type: 'filter',
          filterType: 'search',
          filterValue: message.trim(),
        };
      }
    }

    return null;
  };

  const startNewChat = useCallback(() => {
    setMessages([INITIAL_MESSAGE]);
    setConversationId(null);
    setSearchQuery('');
  }, []);

  const clearHistory = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      if (conversationId) {
        await supabase
          .from('conversations')
          .delete()
          .eq('id', conversationId);
      }

      setMessages([INITIAL_MESSAGE]);
      setConversationId(null);
      setSearchQuery('');

      toast({
        title: 'Chat cleared',
        description: 'Your conversation has been cleared.',
      });
    } catch (error) {
      console.error('Error clearing history:', error);
    }
  }, [conversationId, toast]);

  const value: BoBoContextValue = {
    messages,
    isLoading,
    currentContext,
    setCurrentContext,
    isExpanded,
    setIsExpanded,
    sendMessage,
    startNewChat,
    clearHistory,
    searchQuery,
    setSearchQuery,
    onFilterAction,
    setOnFilterAction,
  };

  return (
    <BoBoContext.Provider value={value}>
      {children}
    </BoBoContext.Provider>
  );
}

export function useBoBoContext() {
  const context = useContext(BoBoContext);
  if (!context) {
    throw new Error('useBoBoContext must be used within a BoBoProvider');
  }
  return context;
}
