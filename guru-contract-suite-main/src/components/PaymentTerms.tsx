import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export type PaymentStructure = "full" | "per-stage" | "custom-split";

interface PaymentTermsProps {
  paymentStructure: PaymentStructure;
  customSplitRatio: string;
  isEditMode: boolean;
  onPaymentStructureChange: (structure: PaymentStructure) => void;
  onCustomSplitChange: (ratio: string) => void;
  stageCount: number;
}

export const PaymentTerms = ({
  paymentStructure,
  customSplitRatio,
  isEditMode,
  onPaymentStructureChange,
  onCustomSplitChange,
  stageCount,
}: PaymentTermsProps) => {
  // Parse first percentage
  const firstPercent = parseInt(customSplitRatio.split("/")[0]) || 50;
  const secondPercent = 100 - firstPercent;

  const handleFirstPercentChange = (value: string) => {
    const numValue = parseInt(value) || 0;
    const clampedValue = Math.min(99, Math.max(1, numValue));
    onCustomSplitChange(`${clampedValue}/${100 - clampedValue}`);
  };

  const getPaymentDescription = () => {
    switch (paymentStructure) {
      case "full":
        return "Full payment is required upfront to initiate work. Funds will be held securely and released to the supplier upon confirmed completion of the work.";
      case "per-stage":
        return "Payment for each stage is required to initiate that stage. Funds will be held securely and released to the supplier upon confirmed completion of the relevant stage.";
      case "custom-split":
        return `${firstPercent}% of the total fee is due to commence Stage 1. The remaining ${secondPercent}% is due prior to commencing Stage 2. Funds for each stage will be held securely and released to the supplier upon confirmed completion of that stage.`;
      default:
        return "";
    }
  };

  return (
    <Card className="p-6 space-y-4 bg-card border-border">
      <h3 className="text-xl font-serif font-semibold text-primary">Payment Terms</h3>

      {isEditMode ? (
        <RadioGroup value={paymentStructure} onValueChange={(value) => onPaymentStructureChange(value as PaymentStructure)}>
          <div className="space-y-3">
            <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <RadioGroupItem value="full" id="full" />
              <Label htmlFor="full" className="flex-1 cursor-pointer">
                <span className="font-medium">Full Payment Upfront</span>
                <p className="text-sm text-muted-foreground mt-1">Complete payment required before work begins</p>
              </Label>
            </div>

            <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <RadioGroupItem value="per-stage" id="per-stage" />
              <Label htmlFor="per-stage" className="flex-1 cursor-pointer">
                <span className="font-medium">Pay Per Stage</span>
                <p className="text-sm text-muted-foreground mt-1">Payment required before each stage begins</p>
              </Label>
            </div>

            <div className="flex items-start space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <RadioGroupItem value="custom-split" id="custom-split" className="mt-1" />
              <div className="flex-1">
                <Label htmlFor="custom-split" className="cursor-pointer">
                  <span className="font-medium">Custom Split (2 Payments)</span>
                  <p className="text-sm text-muted-foreground mt-1">Define custom payment split ratio</p>
                </Label>
                {paymentStructure === "custom-split" && (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground">First:</Label>
                      <Input
                        type="number"
                        value={firstPercent}
                        onChange={(e) => handleFirstPercentChange(e.target.value)}
                        className="w-20"
                        min="1"
                        max="99"
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground">Second:</Label>
                      <Input
                        type="number"
                        value={secondPercent}
                        className="w-20 bg-muted"
                        disabled
                        readOnly
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </RadioGroup>
      ) : (
        <div className="prose prose-sm max-w-none">
          <p className="text-sm leading-relaxed text-muted-foreground">{getPaymentDescription()}</p>
        </div>
      )}

      <div className="pt-4 border-t border-border">
        <p className="text-sm text-muted-foreground leading-relaxed">
          This fee proposal is valid for 14 days from the date of issue. By signing this document, providing written
          confirmation (including via email), or making any payment (whether a deposit or full payment), the client
          acknowledges and agrees to the terms outlined in this proposal and enters into a binding agreement. If this
          proposal is not accepted within this time frame, its terms may be subject to review and revision.
        </p>
      </div>
    </Card>
  );
};
