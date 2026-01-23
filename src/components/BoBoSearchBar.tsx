import { useState, useEffect, useCallback } from 'react';
import { Sparkles, Send, Loader2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useBoBoContext, PageContext } from '@/contexts/BoBoContext';
import { cn } from '@/lib/utils';

interface BoBoSearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  className?: string;
}

// Context-specific quick actions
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

// Analyze search query and generate BoBo response
function analyzeSearchQuery(query: string, context: PageContext): { filterValue: string; boboResponse: string } {
  const lowerQuery = query.toLowerCase().trim();
  
  // Detect vendor names
  const vendors = ['dell', 'hp', 'lenovo', 'microsoft', 'cisco', 'apple', 'asus', 'acer'];
  const detectedVendor = vendors.find(v => lowerQuery.includes(v));
  
  // Detect product types
  const productTypes = ['laptop', 'desktop', 'server', 'monitor', 'endpoint', 'security', 'protection'];
  const detectedProduct = productTypes.find(p => lowerQuery.includes(p));
  
  // Detect status keywords by context
  const statusKeywords: Record<PageContext, Record<string, string>> = {
    quotes: {
      'active': 'active',
      'draft': 'draft',
      'approval': 'approval',
      'awaiting': 'approval',
      'pending': 'approval',
      'ready': 'procure',
      'purchase': 'procure',
      'expired': 'expired',
      'expiring': 'expiring',
    },
    projects: {
      'active': 'active',
      'pending': 'pending_approval',
      'approval': 'pending_approval',
      'completed': 'completed',
      'done': 'completed',
      'planning': 'planning',
      'in progress': 'in_progress',
    },
    business_cases: {
      'draft': 'draft',
      'approved': 'approved',
      'submitted': 'submitted',
      'rejected': 'rejected',
      'review': 'in_review',
    },
    dashboard: {},
    chat_history: {},
    marketplace: {},
  };
  
  const contextStatuses = statusKeywords[context] || {};
  let detectedStatus = '';
  for (const [keyword, status] of Object.entries(contextStatuses)) {
    if (lowerQuery.includes(keyword)) {
      detectedStatus = status;
      break;
    }
  }
  
  // Detect price filters
  const priceMatch = lowerQuery.match(/under\s*\$?([\d,]+)|below\s*\$?([\d,]+)|less\s+than\s*\$?([\d,]+)/);
  const overPriceMatch = lowerQuery.match(/over\s*\$?([\d,]+)|above\s*\$?([\d,]+)|more\s+than\s*\$?([\d,]+)/);
  
  // Detect tier/category
  const tiers = ['affordable', 'budget', 'cheap', 'standard', 'mid', 'premium', 'high-end', 'expensive'];
  const detectedTier = tiers.find(t => lowerQuery.includes(t));
  
  // Detect ROI (for business cases)
  const hasHighRoi = lowerQuery.includes('high roi') || lowerQuery.includes('best roi');
  
  // Build filter value (the actual search term to use)
  let filterValue = query;
  
  // Generate conversational BoBo response based on context
  let boboResponse = '';
  
  if (context === 'quotes') {
    if (detectedVendor) {
      boboResponse = `🔍 Searching for ${detectedVendor.charAt(0).toUpperCase() + detectedVendor.slice(1)} quotes...`;
      filterValue = detectedVendor;
    } else if (detectedProduct) {
      boboResponse = `🔍 Finding ${detectedProduct} quotes...`;
      filterValue = detectedProduct;
    } else if (detectedStatus) {
      boboResponse = `📋 Filtering ${detectedStatus.replace('_', ' ')} quotes...`;
      filterValue = detectedStatus;
    } else if (priceMatch) {
      const price = priceMatch[1] || priceMatch[2] || priceMatch[3];
      boboResponse = `💰 Finding quotes under $${price}...`;
      filterValue = `under ${price}`;
    } else if (detectedTier) {
      boboResponse = `🏷️ Showing ${detectedTier} tier options...`;
      filterValue = detectedTier;
    } else {
      boboResponse = `🔍 Searching quotes for "${query}"...`;
    }
  } else if (context === 'projects') {
    if (detectedVendor) {
      boboResponse = `🔍 Finding ${detectedVendor.charAt(0).toUpperCase() + detectedVendor.slice(1)} projects...`;
      filterValue = detectedVendor;
    } else if (detectedProduct) {
      boboResponse = `🔍 Searching ${detectedProduct} projects...`;
      filterValue = detectedProduct;
    } else if (detectedStatus) {
      boboResponse = `📋 Filtering ${detectedStatus.replace('_', ' ')} projects...`;
      filterValue = detectedStatus;
    } else {
      boboResponse = `🔍 Searching projects for "${query}"...`;
    }
  } else if (context === 'business_cases') {
    if (hasHighRoi) {
      boboResponse = `📈 Finding high ROI business cases...`;
      filterValue = 'high roi';
    } else if (detectedVendor) {
      boboResponse = `🔍 Finding ${detectedVendor.charAt(0).toUpperCase() + detectedVendor.slice(1)} business cases...`;
      filterValue = detectedVendor;
    } else if (detectedStatus) {
      boboResponse = `📋 Filtering ${detectedStatus.replace('_', ' ')} cases...`;
      filterValue = detectedStatus;
    } else if (priceMatch) {
      const price = priceMatch[1] || priceMatch[2] || priceMatch[3];
      boboResponse = `💰 Finding cases under $${price}...`;
      filterValue = `under ${price}`;
    } else {
      boboResponse = `🔍 Searching business cases for "${query}"...`;
    }
  } else {
    boboResponse = `🔍 Searching for "${query}"...`;
  }
  
  return { filterValue, boboResponse };
}

export function BoBoSearchBar({ placeholder, onSearch, className }: BoBoSearchBarProps) {
  const { currentContext, setIsExpanded } = useBoBoContext();
  const [localQuery, setLocalQuery] = useState('');
  const [boboResponse, setBoboResponse] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const quickActions = quickActionsByContext[currentContext] || [];

  // Clear response after delay
  useEffect(() => {
    if (boboResponse) {
      const timer = setTimeout(() => setBoboResponse(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [boboResponse]);

  const handleSearch = useCallback((query: string) => {
    if (!query.trim()) {
      onSearch('');
      setBoboResponse('');
      return;
    }
    
    setIsSearching(true);
    
    // Analyze the query and get filter + response
    const { filterValue, boboResponse: response } = analyzeSearchQuery(query, currentContext);
    
    // Apply filter immediately (no AI call)
    onSearch(filterValue);
    setBoboResponse(response);
    
    // Brief loading state for UX
    setTimeout(() => {
      setIsSearching(false);
    }, 300);
  }, [currentContext, onSearch]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && localQuery.trim()) {
      handleSearch(localQuery);
    }
  };

  const handleQuickAction = (query: string) => {
    setLocalQuery(query);
    handleSearch(query);
  };

  const handleClearSearch = () => {
    setLocalQuery('');
    onSearch('');
    setBoboResponse('');
  };

  const defaultPlaceholder = currentContext === 'quotes' 
    ? "Ask BoBo to find quotes... (e.g., 'show Dell quotes', 'find laptops under $30k')"
    : currentContext === 'projects'
    ? "Ask BoBo to find projects... (e.g., 'show active projects', 'find laptop projects')"
    : currentContext === 'business_cases'
    ? "Ask BoBo to find cases... (e.g., 'show approved', 'find high ROI cases')"
    : `Ask BoBo to search ${currentContext.replace('_', ' ')}...`;

  return (
    <div className={cn('space-y-3', className)}>
      {/* Search Bar */}
      <div className="relative">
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
                if (!e.target.value.trim()) {
                  onSearch('');
                  setBoboResponse('');
                }
              }}
              onKeyPress={handleKeyPress}
              placeholder={placeholder || defaultPlaceholder}
              className="pl-14 pr-10 h-12 text-base"
            />
            {localQuery && (
              <button
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button
            onClick={() => handleSearch(localQuery)}
            disabled={isSearching || !localQuery.trim()}
            size="lg"
            className="h-12 px-4"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* BoBo Response Toast */}
        {boboResponse && (
          <div className="absolute top-full left-0 right-0 mt-2 z-10">
            <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-in slide-in-from-top-2 duration-200">
              <Sparkles className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm font-medium">{boboResponse}</span>
            </div>
          </div>
        )}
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
