import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/formatCurrency";

interface FinancialSummaryProps {
  subtotal: number;
  includeVAT: boolean;
  onVATToggle: (checked: boolean) => void;
  isEditMode: boolean;
}

const HIIGURU_SERVICE_FEE_PERCENT = 10;

export const FinancialSummary = ({ subtotal, includeVAT, onVATToggle, isEditMode }: FinancialSummaryProps) => {
  const vatAmount = includeVAT ? subtotal * 0.2 : 0;
  const total = subtotal + vatAmount;
  const serviceFee = subtotal * (HIIGURU_SERVICE_FEE_PERCENT / 100);
  const yourEarnings = subtotal - serviceFee;

  return (
    <Card className="p-6 bg-primary/5 border-primary/20">
      <div className="space-y-4">
        <div className="flex justify-between items-center text-base">
          <span className="font-medium text-foreground">Total Project Fees</span>
          <span className="font-semibold text-primary">{formatCurrency(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between py-2 border-t border-border">
          <div className="flex items-center gap-3">
            {isEditMode && (
              <Switch
                id="vat-toggle"
                checked={includeVAT}
                onCheckedChange={onVATToggle}
              />
            )}
            <Label htmlFor="vat-toggle" className="text-base font-medium cursor-pointer">
              VAT 20%
            </Label>
          </div>
          <span className="font-semibold text-foreground">{formatCurrency(vatAmount)}</span>
        </div>

        <div className="flex justify-between items-center pt-3 border-t-2 border-primary/30">
          <span className="text-lg font-semibold text-primary">Total Project Fees (inc. VAT)</span>
          <span className="text-2xl font-bold text-primary">{formatCurrency(total)}</span>
        </div>

        {/* Earnings Breakdown */}
        <div className="pt-4 mt-4 border-t border-border space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">HiiGuru Service Fee ({HIIGURU_SERVICE_FEE_PERCENT}%)</span>
            <span className="text-muted-foreground">-{formatCurrency(serviceFee)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-semibold text-success">Your Earnings</span>
            <span className="font-bold text-success text-lg">{formatCurrency(yourEarnings)}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
