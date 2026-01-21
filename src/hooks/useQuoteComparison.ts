import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

interface QuoteComparisonState {
  compareMode: boolean;
  selectedQuoteIds: string[];
  showComparison: boolean;
}

export function useQuoteComparison() {
  const [state, setState] = useState<QuoteComparisonState>({
    compareMode: false,
    selectedQuoteIds: [],
    showComparison: false,
  });
  const { toast } = useToast();

  const toggleCompareMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      compareMode: !prev.compareMode,
      selectedQuoteIds: prev.compareMode ? [] : prev.selectedQuoteIds,
    }));
  }, []);

  const toggleQuoteSelection = useCallback((quoteId: string) => {
    setState((prev) => {
      const isSelected = prev.selectedQuoteIds.includes(quoteId);

      if (isSelected) {
        // Remove from selection
        return {
          ...prev,
          selectedQuoteIds: prev.selectedQuoteIds.filter((id) => id !== quoteId),
        };
      }

      // If already at max (2), replace the oldest selection
      if (prev.selectedQuoteIds.length >= 2) {
        toast({
          title: "Maximum 2 quotes",
          description: "The oldest selection was replaced.",
        });
        return {
          ...prev,
          selectedQuoteIds: [...prev.selectedQuoteIds.slice(1), quoteId],
        };
      }

      // Add to selection
      return {
        ...prev,
        selectedQuoteIds: [...prev.selectedQuoteIds, quoteId],
      };
    });
  }, [toast]);

  const openComparison = useCallback(() => {
    if (state.selectedQuoteIds.length !== 2) {
      toast({
        title: "Select 2 quotes",
        description: "Please select exactly 2 quotes to compare.",
        variant: "destructive",
      });
      return;
    }
    setState((prev) => ({ ...prev, showComparison: true }));
  }, [state.selectedQuoteIds.length, toast]);

  const closeComparison = useCallback(() => {
    setState({
      compareMode: false,
      selectedQuoteIds: [],
      showComparison: false,
    });
  }, []);

  const isQuoteSelected = useCallback(
    (quoteId: string) => state.selectedQuoteIds.includes(quoteId),
    [state.selectedQuoteIds]
  );

  return {
    compareMode: state.compareMode,
    selectedQuoteIds: state.selectedQuoteIds,
    showComparison: state.showComparison,
    selectionCount: state.selectedQuoteIds.length,
    canCompare: state.selectedQuoteIds.length === 2,
    toggleCompareMode,
    toggleQuoteSelection,
    openComparison,
    closeComparison,
    isQuoteSelected,
  };
}
