import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, DollarSign, Calendar, Calculator, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface ROISummaryCardProps {
  totalInvestment: number;
  annualSavings: number;
  className?: string;
  showInsights?: boolean;
  showInterpretation?: boolean;
}

interface ROIMetrics {
  roiPercentage: number;
  paybackPeriodMonths: number;
  threeYearValue: number;
  fiveYearValue: number;
  breakEvenDate: Date;
  isValid: boolean;
}

interface ROIQuality {
  label: string;
  colorClass: string;
  bgClass: string;
}

const getROIQuality = (roiPercentage: number): ROIQuality => {
  if (roiPercentage >= 100) {
    return { label: "Excellent", colorClass: "text-emerald-700", bgClass: "bg-emerald-600" };
  }
  if (roiPercentage >= 50) {
    return { label: "Strong", colorClass: "text-emerald-600", bgClass: "bg-emerald-500" };
  }
  if (roiPercentage >= 25) {
    return { label: "Good", colorClass: "text-green-500", bgClass: "bg-green-400" };
  }
  if (roiPercentage >= 10) {
    return { label: "Moderate", colorClass: "text-amber-500", bgClass: "bg-amber-500" };
  }
  return { label: "Low", colorClass: "text-red-500", bgClass: "bg-red-500" };
};

const getInterpretationText = (roiPercentage: number): string => {
  if (roiPercentage >= 100) {
    return "Outstanding ROI! This investment will more than double your money annually. Strong business case for immediate approval.";
  }
  if (roiPercentage >= 50) {
    return "Strong ROI! This investment delivers substantial returns and should be prioritized.";
  }
  if (roiPercentage >= 25) {
    return "Good ROI. This investment shows solid returns and is worth pursuing.";
  }
  if (roiPercentage >= 10) {
    return "Moderate ROI. Consider if strategic value or other benefits justify the investment.";
  }
  return "Low ROI. Carefully evaluate if non-financial benefits warrant this investment.";
};

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

const formatMonths = (months: number): string => {
  if (months < 1) {
    return "< 1 month";
  }
  const rounded = Math.round(months * 10) / 10;
  return rounded === 1 ? "1 month" : `${rounded.toFixed(1)} months`;
};

export const ROISummaryCard = ({
  totalInvestment,
  annualSavings,
  className,
  showInsights = true,
  showInterpretation = true,
}: ROISummaryCardProps) => {
  const metrics: ROIMetrics = useMemo(() => {
    if (totalInvestment <= 0 || annualSavings <= 0) {
      return {
        roiPercentage: 0,
        paybackPeriodMonths: 0,
        threeYearValue: 0,
        fiveYearValue: 0,
        breakEvenDate: new Date(),
        isValid: false,
      };
    }

    const roiPercentage = (annualSavings / totalInvestment) * 100;
    const paybackPeriodMonths = (totalInvestment / annualSavings) * 12;
    const threeYearValue = annualSavings * 3;
    const fiveYearValue = annualSavings * 5;
    const breakEvenDate = new Date(
      Date.now() + paybackPeriodMonths * 30.44 * 24 * 60 * 60 * 1000
    );

    return {
      roiPercentage,
      paybackPeriodMonths,
      threeYearValue,
      fiveYearValue,
      breakEvenDate,
      isValid: true,
    };
  }, [totalInvestment, annualSavings]);

  const quality = useMemo(
    () => getROIQuality(metrics.roiPercentage),
    [metrics.roiPercentage]
  );

  if (!metrics.isValid) {
    return (
      <Card className={cn("border-none shadow-md", className)}>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 text-muted-foreground mb-4">
            <Calculator className="w-6 h-6" />
            <h3 className="text-lg font-semibold">ROI Summary</h3>
          </div>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Calculator className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">
              Enter Total Investment and Annual Savings to see ROI calculations
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-none shadow-lg overflow-hidden",
        "bg-gradient-to-br from-accent/90 to-emerald-600",
        className
      )}
    >
      <CardContent className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-white">
            <Calculator className="w-6 h-6" />
            <h3 className="text-xl font-bold">ROI Summary</h3>
          </div>
          <Badge className={cn("text-white font-bold", quality.bgClass)}>
            {quality.label}
          </Badge>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* ROI Percentage */}
          <div className="bg-card/95 rounded-xl p-5 shadow-md transition-transform hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-7 h-7 text-accent-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  ROI Percentage
                </p>
                <p className="text-3xl font-extrabold text-accent truncate">
                  {formatPercentage(metrics.roiPercentage)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Return on Investment
                </p>
              </div>
            </div>
          </div>

          {/* Annual Savings */}
          <div className="bg-card/95 rounded-xl p-5 shadow-md transition-transform hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-7 h-7 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Annual Savings
                </p>
                <p className="text-3xl font-extrabold text-primary truncate">
                  {formatCurrency(annualSavings)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Yearly cost reduction
                </p>
              </div>
            </div>
          </div>

          {/* Payback Period */}
          <div className="bg-card/95 rounded-xl p-5 shadow-md transition-transform hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                <Calendar className="w-7 h-7 text-secondary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Payback Period
                </p>
                <p className="text-3xl font-extrabold text-secondary truncate">
                  {formatMonths(metrics.paybackPeriodMonths)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Time to break even
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Insights */}
        {showInsights && (
          <div className="flex flex-wrap gap-4 p-4 bg-white/20 rounded-xl">
            <div className="flex-1 min-w-[140px] text-white">
              <p className="text-xs font-semibold opacity-90 mb-1">3-Year Value</p>
              <p className="text-lg font-bold">{formatCurrency(metrics.threeYearValue)}</p>
            </div>
            <div className="flex-1 min-w-[140px] text-white">
              <p className="text-xs font-semibold opacity-90 mb-1">5-Year Value</p>
              <p className="text-lg font-bold">{formatCurrency(metrics.fiveYearValue)}</p>
            </div>
            <div className="flex-1 min-w-[140px] text-white">
              <p className="text-xs font-semibold opacity-90 mb-1">Break-Even Date</p>
              <p className="text-lg font-bold">
                {metrics.breakEvenDate.toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        )}

        {/* Interpretation */}
        {showInterpretation && (
          <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4">
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-2">
              <Lightbulb className="w-4 h-4" />
              <span>What This Means</span>
            </div>
            <p className="text-white/95 text-sm leading-relaxed">
              {getInterpretationText(metrics.roiPercentage)}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
