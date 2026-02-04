import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Headphones } from 'lucide-react';
import { PreSalesHelpModal } from './PreSalesHelpModal';

interface PreSalesHelpButtonProps {
  wizardContext?: Record<string, unknown>;
  sourcePage?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
}

export const PreSalesHelpButton = ({
  wizardContext,
  sourcePage,
  variant = 'outline',
  size = 'default',
  className = '',
}: PreSalesHelpButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setIsModalOpen(true)}
        className={className}
      >
        <Headphones className="h-4 w-4 mr-2" />
        Need Help? Ask a Pre-Sales Engineer
      </Button>
      
      <PreSalesHelpModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        wizardContext={wizardContext}
        sourcePage={sourcePage}
      />
    </>
  );
};
