import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Lock, CreditCard } from "lucide-react";
import { formatCurrency } from "@/lib/formatCurrency";

interface Contract {
  id: string;
  reference_number: string;
  customer_name: string;
  customer_company: string | null;
  guru_name: string;
  guru_company: string | null;
  status: string;
  payment_structure: string;
  include_vat: boolean;
  subtotal: number;
}

interface Stage {
  id: string;
  title: string;
  description: string;
  cost: number;
  payment_enabled: boolean;
  is_paid: boolean;
  stripe_payment_link_id: string;
  order_index: number;
}

export default function ContractPayment() {
  const { contractId } = useParams();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [contract, setContract] = useState<Contract | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast({
        title: "Payment Successful!",
        description: "Your payment has been processed successfully.",
      });
    }
  }, [searchParams, toast]);

  useEffect(() => {
    fetchContractData();
  }, [contractId]);

  const fetchContractData = async () => {
    try {
      setLoading(true);

      const { data: contractData, error: contractError } = await supabase
        .from("contracts")
        .select("*")
        .eq("id", contractId)
        .single();

      if (contractError) throw contractError;
      setContract(contractData);

      const { data: stagesData, error: stagesError } = await supabase
        .from("contract_stages")
        .select("*")
        .eq("contract_id", contractId)
        .order("order_index", { ascending: true });

      if (stagesError) throw stagesError;
      setStages(stagesData);
    } catch (error) {
      console.error("Error fetching contract data:", error);
      toast({
        title: "Error",
        description: "Failed to load contract data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentClick = (paymentLinkId: string) => {
    if (!paymentLinkId) {
      toast({
        title: "Payment Link Unavailable",
        description: "Please contact the Guru for payment details.",
        variant: "destructive",
      });
      return;
    }
    window.open(`https://buy.stripe.com/${paymentLinkId}`, "_blank");
  };

  const calculateTotal = () => {
    const subtotal = stages.reduce((sum, stage) => sum + stage.cost, 0);
    if (contract?.include_vat) {
      return subtotal * 1.2;
    }
    return subtotal;
  };

  const getStageButtonState = (stage: Stage, index: number) => {
    if (stage.is_paid) {
      return { disabled: true, variant: "outline" as const, icon: <CheckCircle2 className="w-4 h-4 text-success" />, text: "Paid" };
    }
    if (!stage.payment_enabled) {
      return { disabled: true, variant: "outline" as const, icon: <Lock className="w-4 h-4" />, text: "Disabled" };
    }
    const previousStages = stages.slice(0, index);
    const allPreviousPaid = previousStages.every((s) => s.is_paid);
    if (!allPreviousPaid) {
      return { disabled: true, variant: "outline" as const, icon: <Lock className="w-4 h-4" />, text: "Locked" };
    }
    return { disabled: false, variant: "default" as const, icon: <CreditCard className="w-4 h-4" />, text: "Pay Now" };
  };

  const paidCount = stages.filter(s => s.is_paid).length;
  const totalPaid = stages.filter(s => s.is_paid).reduce((sum, s) => sum + s.cost, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <h2 className="text-xl font-semibold mb-2">Contract Not Found</h2>
          <p className="text-muted-foreground">The contract you're looking for doesn't exist or has been removed.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2">Payment Portal</h1>
          <p className="text-muted-foreground">Contract: {contract.reference_number}</p>
        </div>

        <Card className="p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">Contract Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Client</p>
              <p className="font-medium">{contract.customer_name}</p>
              {contract.customer_company && (
                <p className="text-sm text-muted-foreground">{contract.customer_company}</p>
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Service Provider</p>
              <p className="font-medium">{contract.guru_name}</p>
              {contract.guru_company && (
                <p className="text-sm text-muted-foreground">{contract.guru_company}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">Status:</p>
            <Badge variant={contract.status === "fully_paid" ? "default" : "secondary"}>
              {contract.status.replace("_", " ").toUpperCase()}
            </Badge>
          </div>
        </Card>

        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Payment Progress</h2>
            <Badge variant={paidCount === stages.length ? "default" : "secondary"} className="text-sm">
              {paidCount} / {stages.length} Stages Paid
            </Badge>
          </div>
          <div className="w-full bg-muted rounded-full h-3 mb-2">
            <div 
              className="bg-success h-3 rounded-full transition-all duration-500"
              style={{ width: `${stages.length > 0 ? (paidCount / stages.length) * 100 : 0}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(totalPaid)} of {formatCurrency(contract.subtotal)} paid
            {contract.include_vat && " (excl. VAT)"}
          </p>
        </Card>

        <Card className="p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-6">Payment Stages</h2>
          <div className="space-y-4">
            {stages.map((stage, index) => {
              const buttonState = getStageButtonState(stage, index);
              const stageTotal = contract.include_vat ? stage.cost * 1.2 : stage.cost;
              
              return (
                <div
                  key={stage.id}
                  className={`border rounded-lg p-4 transition-all ${
                    stage.is_paid 
                      ? 'bg-success/5 border-success/30' 
                      : buttonState.disabled 
                        ? 'bg-muted/30 border-border' 
                        : 'border-primary/30 bg-primary/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg">{stage.title}</h3>
                        {stage.is_paid && (
                          <Badge variant="outline" className="text-success border-success">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Paid
                          </Badge>
                        )}
                      </div>
                      {stage.description && (
                        <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
                          {stage.description}
                        </p>
                      )}
                      <div className="mt-3">
                        <p className="text-xl font-bold">{formatCurrency(stageTotal)}</p>
                        {contract.include_vat && (
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(stage.cost)} + {formatCurrency(stage.cost * 0.2)} VAT
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant={buttonState.variant}
                      disabled={buttonState.disabled}
                      onClick={() => handlePaymentClick(stage.stripe_payment_link_id)}
                      className="flex items-center gap-2 min-w-[120px]"
                    >
                      {buttonState.icon}
                      {buttonState.text}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Contract Value</p>
              <p className="text-3xl font-bold">{formatCurrency(calculateTotal())}</p>
              {contract.include_vat && (
                <p className="text-sm text-muted-foreground">
                  ({formatCurrency(contract.subtotal)} + {formatCurrency(contract.subtotal * 0.2)} VAT)
                </p>
              )}
            </div>
            {stages.every((s) => s.is_paid) && stages.length > 0 ? (
              <Badge className="bg-success text-white text-lg px-6 py-3">
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Fully Paid
              </Badge>
            ) : (
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Remaining Balance</p>
                <p className="text-xl font-semibold text-primary">
                  {formatCurrency(calculateTotal() - (contract.include_vat ? totalPaid * 1.2 : totalPaid))}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
