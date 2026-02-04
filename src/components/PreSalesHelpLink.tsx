import { useState } from 'react';
import { Headphones } from 'lucide-react';
import { PreSalesHelpModal } from './PreSalesHelpModal';

interface PreSalesHelpLinkProps {
  wizardContext?: Record<string, unknown>;
  sourcePage?: string;
  className?: string;
}

/**
 * A link-style trigger for the pre-sales help modal, designed for use in chat interfaces
 */
export const PreSalesHelpLink = ({
  wizardContext,
  sourcePage,
  className = '',
}: PreSalesHelpLinkProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`inline-flex items-center gap-1.5 text-primary hover:text-primary/80 hover:underline transition-colors text-sm font-medium ${className}`}
      >
        <Headphones className="h-3.5 w-3.5" />
        Need Help? Ask a Pre-Sales Engineer
      </button>
      
      <PreSalesHelpModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        wizardContext={wizardContext}
        sourcePage={sourcePage}
      />
    </>
  );
};
