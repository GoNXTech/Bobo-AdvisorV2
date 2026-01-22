import { useState, useEffect } from 'react';
import { Sparkles, Send, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useBoBoContext, PageContext } from '@/contexts/BoBoContext';
import { cn } from '@/lib/utils';

interface BoBoSearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  className?: string;
}

const quickActionsByContext: Record<PageContext, { label: string; query: string }[]> = {
  quotes: [
    { label: '📝 Active Quotes', query: 'active' },
    { label: '⏳ Awaiting Approval', query: 'approval' },
    { label: '✅ Ready to Purchase', query: 'procure' },
    { label: '⏰ Expiring Soon', query: 'expiring' },
  ],
  business_cases: [
    { label: '📝 Drafts', query: 'draft' },
    { label: '✅ Approved', query: 'approved' },
    { label: '📊 High ROI', query: 'high roi' },
    { label: '⏳ Submitted', query: 'submitted' },
  ],
  projects: [
    { label: '🔵 Active', query: 'active' },
    { label: '⏳ Pending Approval', query: 'pending_approval' },
    { label: '✅ Completed', query: 'completed' },
    { label: '📋 Planning', query: 'planning' },
  ],
  dashboard: [],
  chat_history: [],
  marketplace: [],
};

export function BoBoSearchBar({ placeholder, onSearch, className }: BoBoSearchBarProps) {
  const { currentContext, sendMessage, isLoading, setIsExpanded, setOnFilterAction } = useBoBoContext();
  const [localQuery, setLocalQuery] = useState('');

  const quickActions = quickActionsByContext[currentContext] || [];

  // Register filter handler
  useEffect(() => {
    setOnFilterAction((action) => {
      if (action && action.filterValue) {
        onSearch(action.filterValue);
      }
    });
    return () => setOnFilterAction(undefined);
  }, [onSearch, setOnFilterAction]);

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;
    
    // Apply local filter immediately
    onSearch(query);
    
    // Also send to BoBo for conversational context
    await sendMessage(query);
    setLocalQuery('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && localQuery.trim()) {
      handleSearch(localQuery);
    }
  };

  const handleQuickAction = (query: string) => {
    setLocalQuery(query);
    onSearch(query);
  };

  const defaultPlaceholder = `Ask BoBo to search ${currentContext.replace('_', ' ')}...`;

  return (
    <div className={cn('space-y-3', className)}>
      {/* Search Bar */}
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <Input
            value={localQuery}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              // Live filter as user types
              onSearch(e.target.value);
            }}
            onKeyPress={handleKeyPress}
            placeholder={placeholder || defaultPlaceholder}
            className="pl-14 pr-4 h-12 text-base"
          />
        </div>
        <Button
          onClick={() => handleSearch(localQuery)}
          disabled={isLoading || !localQuery.trim()}
          size="lg"
          className="h-12 px-4"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Quick Actions */}
      {quickActions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <Button
              key={action.query}
              variant="outline"
              size="sm"
              onClick={() => handleQuickAction(action.query)}
              className="text-sm hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-colors"
            >
              {action.label}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(true)}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            💬 Chat with BoBo
          </Button>
        </div>
      )}
    </div>
  );
}

export default BoBoSearchBar;
