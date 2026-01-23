import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CheckCircle, AlertCircle, Loader2, RefreshCw, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { arrowApi, InventoryResult } from "@/lib/arrowApi";

interface InventoryStatusBadgeProps {
  sku?: string;
  productName: string;
  quantity?: number;
  initialStatus?: {
    inStock?: boolean;
    available?: number;
    leadTimeDays?: number;
    lastChecked?: string;
  };
  onUpdate?: (result: InventoryResult) => void;
  showRefresh?: boolean;
  compact?: boolean;
}

export const InventoryStatusBadge = ({
  sku,
  productName,
  quantity = 1,
  initialStatus,
  onUpdate,
  showRefresh = true,
  compact = false,
}: InventoryStatusBadgeProps) => {
  const [isChecking, setIsChecking] = useState(false);
  const [inventory, setInventory] = useState<InventoryResult | null>(
    initialStatus
      ? {
          sku: sku || arrowApi.generateSku(productName),
          inStock: initialStatus.inStock ?? true,
          available: initialStatus.available ?? 0,
          leadTimeDays: initialStatus.leadTimeDays ?? 0,
          lastUpdated: initialStatus.lastChecked || new Date().toISOString(),
        }
      : null
  );

  const handleRefresh = async () => {
    setIsChecking(true);
    try {
      const productSku = sku || arrowApi.generateSku(productName, arrowApi.determineVendor(productName));
      const result = await arrowApi.checkInventory(productSku, quantity);
      setInventory(result);
      onUpdate?.(result);
    } catch (error) {
      console.error("Error checking inventory:", error);
    } finally {
      setIsChecking(false);
    }
  };

  if (!inventory) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={handleRefresh}
        disabled={isChecking}
        className="h-7 text-xs"
      >
        {isChecking ? (
          <Loader2 className="w-3 h-3 animate-spin mr-1" />
        ) : (
          <RefreshCw className="w-3 h-3 mr-1" />
        )}
        Check Stock
      </Button>
    );
  }

  const isInStock = inventory.inStock && inventory.available >= quantity;
  const isLimitedStock = inventory.available > 0 && inventory.available < quantity;

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="outline"
              className={cn(
                "gap-1 cursor-help",
                isInStock && "bg-green-500/10 text-green-600 border-green-500/20",
                isLimitedStock && "bg-amber-500/10 text-amber-600 border-amber-500/20",
                !isInStock && !isLimitedStock && "bg-red-500/10 text-red-600 border-red-500/20"
              )}
            >
              {isInStock ? (
                <CheckCircle className="w-3 h-3" />
              ) : (
                <AlertCircle className="w-3 h-3" />
              )}
              {isInStock ? "In Stock" : isLimitedStock ? "Limited" : "Low Stock"}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              <p>{inventory.available} units available</p>
              {inventory.leadTimeDays > 0 && (
                <p className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {inventory.leadTimeDays} day lead time
                </p>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm",
          isInStock && "bg-green-500/10 text-green-600",
          isLimitedStock && "bg-amber-500/10 text-amber-600",
          !isInStock && !isLimitedStock && "bg-red-500/10 text-red-600"
        )}
      >
        {isInStock ? (
          <>
            <CheckCircle className="w-4 h-4" />
            <span>In Stock ({inventory.available} available)</span>
          </>
        ) : isLimitedStock ? (
          <>
            <AlertCircle className="w-4 h-4" />
            <span>Limited Stock - {inventory.leadTimeDays} day lead time</span>
          </>
        ) : (
          <>
            <AlertCircle className="w-4 h-4" />
            <span>Out of Stock - {inventory.leadTimeDays} day lead time</span>
          </>
        )}
      </div>

      {showRefresh && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          disabled={isChecking}
          className="h-7 w-7 p-0"
        >
          {isChecking ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
        </Button>
      )}
    </div>
  );
};
